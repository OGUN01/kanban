import React, { useState, useEffect } from 'react';
import { Subtask, TaskCategory } from '../types';
import { X, Maximize2, Minimize2, Link as LinkIcon, FileText, Plus, Trash2, Sparkles } from 'lucide-react';
import { cn } from '../utils';
import { GoogleGenAI } from '@google/genai';
import { toast } from 'sonner';

interface SubtaskModalProps {
  subtask: Subtask | null;
  category: TaskCategory;
  isOpen: boolean;
  onClose: () => void;
  onSave: (subtask: Subtask) => void;
}

export function SubtaskModal({ subtask, category, isOpen, onClose, onSave }: SubtaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [urls, setUrls] = useState<string[]>(['']);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (isOpen && subtask) {
      setTitle(subtask.title || '');
      setDescription(subtask.description || '');
      
      // Migrate old single url to urls array if needed
      const initialUrls = subtask.urls && subtask.urls.length > 0 
        ? [...subtask.urls] 
        : (subtask.url ? [subtask.url] : ['']);
      setUrls(initialUrls);
      
      setIsFullScreen(false);
    }
  }, [isOpen, subtask]);

  if (!isOpen || !subtask) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    
    const validUrls = urls.filter(u => u.trim() !== '');
    
    onSave({
      ...subtask,
      title: title.trim(),
      description: description.trim(),
      urls: validUrls,
      url: validUrls[0] || '', // Keep for backward compatibility
    });
    onClose();
  };

  const getYoutubeVideoId = (url: string) => {
    if (!url) return null;
    const match = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
    return match ? match[1] : null;
  };

  const videoIds = urls.map(getYoutubeVideoId).filter(Boolean) as string[];

  const handleAIGenerate = async () => {
    const validUrls = urls.filter(u => u.trim() !== '');
    if (!title.trim()) {
      toast.error('Please enter a title first');
      return;
    }
    if (validUrls.length === 0) {
      toast.error('Please add at least one URL for research');
      return;
    }

    setIsGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      
      let prompt = '';
      const baseContext = `Reference URLs:\n${validUrls.join('\n')}`;
      
      switch (category) {
        case 'youtube':
          prompt = `I am making a video about: "${title}".\n\nPlease analyze the provided URLs and generate the following for my YouTube video:\n1. **Best Titles**: 3 highly engaging, high-CTR title options.\n2. **Description**: A compelling YouTube description (including hooks and timestamps if applicable).\n3. **Tags**: A comma-separated list of SEO-optimized tags.\n4. **Full Script**: A complete, engaging video script based on the research from the URLs.\n\n${baseContext}`;
          break;
        case 'engineering':
          prompt = `I am working on an engineering/coding task about: "${title}".\n\nPlease analyze the provided URLs and generate the following:\n1. **Technical Summary**: A brief summary of the concepts or solutions found.\n2. **Implementation Plan**: Step-by-step approach to implement this.\n3. **Code Snippets / Architecture**: Key takeaways, libraries to use, or code structure.\n4. **Potential Pitfalls**: Things to watch out for based on the research.\n\n${baseContext}`;
          break;
        case 'marketing':
          prompt = `I am working on a marketing campaign/task about: "${title}".\n\nPlease analyze the provided URLs and generate the following:\n1. **Key Messaging**: Core value propositions and hooks.\n2. **Target Audience Insights**: Who this appeals to based on the research.\n3. **Actionable Strategy**: Step-by-step marketing plan.\n4. **Copywriting Ideas**: Catchy headlines and email/social media copy snippets.\n\n${baseContext}`;
          break;
        default:
          prompt = `I am working on a task about: "${title}".\n\nPlease analyze the provided URLs and generate a comprehensive summary, key takeaways, and an actionable step-by-step plan based on the research.\n\n${baseContext}`;
          break;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          tools: [{ urlContext: {} }]
        }
      });

      if (response.text) {
        setDescription(prev => prev ? `${prev}\n\n---\n\n${response.text}` : response.text);
        toast.success('Content generated successfully!');
      } else {
        throw new Error('No content generated');
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to generate content. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const generateButtonText = category === 'youtube' ? 'AI Generate Script' : 'AI Generate Notes';

  return (
    <div className={cn(
      "fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm transition-all",
      isFullScreen ? "p-0" : "p-0 sm:p-4"
    )}>
      <div className={cn(
        "bg-zinc-950 border-zinc-800 flex flex-col transition-all duration-200",
        isFullScreen
          ? "w-full h-full rounded-none border-0"
          : "rounded-none sm:rounded-2xl w-full h-full sm:h-auto sm:max-w-2xl sm:max-h-[90vh] shadow-2xl overflow-hidden border-0 sm:border"
      )}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800 shrink-0">
          <h2 className="text-lg font-semibold text-zinc-100">
            Edit Subtask
          </h2>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsFullScreen(!isFullScreen)} 
              className="text-zinc-400 hover:text-white transition-colors p-1"
              title={isFullScreen ? "Minimize" : "Maximize"}
            >
              {isFullScreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            </button>
            <button onClick={onClose} className="text-zinc-400 hover:text-white transition-colors p-1">
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-5 overflow-y-auto">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Subtask title..."
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
              autoFocus
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                <LinkIcon size={12} /> Research URLs
              </label>
              <button
                type="button"
                onClick={() => setUrls([...urls, ''])}
                className="flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                <Plus size={12} /> Add URL
              </button>
            </div>
            
            {urls.map((url, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => {
                    const newUrls = [...urls];
                    newUrls[index] = e.target.value;
                    setUrls(newUrls);
                  }}
                  placeholder="https://youtube.com/... or https://article.com/..."
                  className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => {
                    const newUrls = urls.filter((_, i) => i !== index);
                    setUrls(newUrls.length ? newUrls : ['']);
                  }}
                  className="p-2 text-zinc-500 hover:text-red-400 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          {videoIds.length > 0 && (
            <div className={cn("grid gap-4", videoIds.length > 1 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1")}>
              {videoIds.map((id, i) => (
                <div key={i} className="aspect-video w-full rounded-lg overflow-hidden border border-zinc-800 bg-black">
                  <iframe
                    width="100%"
                    height="100%"
                    src={`https://www.youtube.com/embed/${id}`}
                    title="YouTube video player"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                </div>
              ))}
            </div>
          )}

          <div className="flex-1 flex flex-col mt-2">
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                <FileText size={12} /> Notes & Script
              </label>
              <button
                type="button"
                onClick={handleAIGenerate}
                disabled={isGenerating || urls.filter(u => u.trim() !== '').length === 0}
                className="flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 disabled:opacity-50 transition-colors"
              >
                <Sparkles size={12} />
                {isGenerating ? 'Generating...' : generateButtonText}
              </button>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={isFullScreen ? 12 : 5}
              className="w-full flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all resize-none"
              placeholder={`Add research notes, links, or click '${generateButtonText}' to automatically write content from your URLs...`}
            />
          </div>

          <div className="pt-4 mt-auto border-t border-zinc-800 flex justify-end gap-3 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-zinc-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Save Subtask
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
