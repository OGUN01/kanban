import React, { useState, useEffect } from 'react';
import { Task, TaskStatus, TaskCategory, CATEGORIES, Subtask } from '../types';
import { X, Sparkles, Clock, Calendar, Maximize2, Minimize2, Plus, Trash2, Edit2 } from 'lucide-react';
import { cn } from '../utils';
import { toast } from 'sonner';
import { GoogleGenAI } from '@google/genai';
import { v4 as uuidv4 } from 'uuid';
import { SubtaskModal } from './SubtaskModal';

interface TaskModalProps {
  task?: Task | null;
  defaultStatus?: TaskStatus;
  isOpen: boolean;
  onClose: () => void;
  onSave: (task: Partial<Task>) => void;
}

export function TaskModal({ task, defaultStatus, isOpen, onClose, onSave }: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('engineering');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [estimatedTime, setEstimatedTime] = useState<number | ''>('');
  const [dueDate, setDueDate] = useState('');
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [editingSubtask, setEditingSubtask] = useState<Subtask | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle(task?.title || '');
      setDescription(task?.description || '');
      setCategory(task?.category || 'engineering');
      setStatus(task?.status || defaultStatus || 'todo');
      setEstimatedTime(task?.estimated_time || '');
      setDueDate(task?.due_date || '');
      setSubtasks(task?.subtasks || []);
      setIsFullScreen(false);
      setEditingSubtask(null);
    }
  }, [isOpen, task, defaultStatus]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    
    onSave({
      id: task?.id,
      title: title.trim(),
      description: description.trim(),
      category,
      status,
      estimated_time: estimatedTime === '' ? undefined : Number(estimatedTime),
      due_date: dueDate || undefined,
      subtasks,
    });
    onClose();
  };

  const handleAIBreakdown = async () => {
    if (!title.trim() && !description.trim()) {
      toast.error('Please enter a title or description first');
      return;
    }
    setIsGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `Break down the following task into an actionable list of subtasks.
Task: ${title || 'Untitled Task'}
Details: ${description || 'None'}

Output ONLY a valid JSON array of strings representing the subtasks. Example: ["Subtask 1", "Subtask 2"]
Do not include any other text or markdown formatting outside the JSON array.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        }
      });
      
      const breakdownText = response.text;
      
      if (breakdownText) {
        try {
          const parsed = JSON.parse(breakdownText);
          if (Array.isArray(parsed)) {
            const newSubtasks = parsed.map(st => ({ id: uuidv4(), title: st, completed: false }));
            setSubtasks(prev => [...prev, ...newSubtasks]);
            toast.success('Subtasks generated successfully');
          } else {
            throw new Error('Invalid format');
          }
        } catch (e) {
          // Fallback if it's not a JSON array
          setDescription(prev => prev ? `${prev}\n\n${breakdownText}` : breakdownText);
          toast.success('Breakdown added to description');
        }
      } else {
        throw new Error('No breakdown received');
      }
    } catch (error) {
      console.error('Failed to generate breakdown', error);
      toast.error('Failed to generate AI breakdown. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      <div className={cn(
        "fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-all",
        isFullScreen ? "p-0" : "p-0 sm:p-4"
      )}>
        <div className={cn(
          "bg-zinc-950 border-zinc-800 flex flex-col transition-all duration-200",
          isFullScreen
            ? "w-full h-full rounded-none border-0"
            : "rounded-none sm:rounded-2xl w-full h-full sm:h-auto sm:max-w-md sm:max-h-[90vh] shadow-2xl overflow-hidden border-0 sm:border"
        )}>
          <div className="flex items-center justify-between p-4 border-b border-zinc-800 shrink-0">
            <h2 className="text-lg font-semibold text-zinc-100">
              {task ? 'Edit Task' : 'New Task'}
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

          <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-5 overflow-y-auto">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What needs to be done?"
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                autoFocus
              />
            </div>

            <div className={cn("grid gap-5", isFullScreen ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1")}>
              <div className="flex flex-col gap-5">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Add details, links, or notes... (Markdown supported)"
                    rows={isFullScreen ? 12 : 4}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wider flex items-center gap-1">
                      <Clock size={12} /> Est. Time (min)
                    </label>
                    <input
                      type="number"
                      value={estimatedTime}
                      onChange={(e) => setEstimatedTime(e.target.value ? Number(e.target.value) : '')}
                      placeholder="e.g. 30"
                      min="1"
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wider flex items-center gap-1">
                      <Calendar size={12} /> Due Date
                    </label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-zinc-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all [color-scheme:dark]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5 uppercase tracking-wider">Category</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.entries(CATEGORIES) as [TaskCategory, typeof CATEGORIES[TaskCategory]][]).map(([key, config]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setCategory(key)}
                        className={cn(
                          "flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-all",
                          category === key 
                            ? config.color 
                            : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                        )}
                      >
                        {config.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-zinc-400 uppercase tracking-wider">Subtasks</label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleAIBreakdown}
                      disabled={(!title.trim() && !description.trim()) || isGenerating}
                      className="flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 disabled:opacity-50 transition-colors"
                    >
                      <Sparkles size={12} />
                      {isGenerating ? 'Generating...' : 'AI Breakdown'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubtasks([...subtasks, { id: uuidv4(), title: '', completed: false }])}
                      className="flex items-center gap-1 text-xs font-medium text-zinc-300 hover:text-white transition-colors"
                    >
                      <Plus size={12} /> Add
                    </button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  {subtasks.map((subtask, index) => (
                    <div key={subtask.id} className="flex items-start gap-2 group">
                      <input
                        type="checkbox"
                        checked={subtask.completed}
                        onChange={(e) => {
                          const newSubtasks = [...subtasks];
                          newSubtasks[index].completed = e.target.checked;
                          setSubtasks(newSubtasks);
                        }}
                        className="mt-1.5 accent-indigo-500 w-4 h-4 rounded border-zinc-700 bg-zinc-900"
                      />
                      <input
                        type="text"
                        value={subtask.title}
                        onChange={(e) => {
                          const newSubtasks = [...subtasks];
                          newSubtasks[index].title = e.target.value;
                          setSubtasks(newSubtasks);
                        }}
                        placeholder="Subtask title..."
                        className={cn(
                          "flex-1 bg-transparent border-b border-transparent hover:border-zinc-800 focus:border-indigo-500 px-1 py-1 text-sm focus:outline-none transition-colors",
                          subtask.completed ? "line-through text-zinc-500" : "text-zinc-100"
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setEditingSubtask(subtask)}
                        className="p-1.5 text-zinc-600 hover:text-indigo-400 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all"
                        title="Open Subtask Details"
                      >
                        <Maximize2 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSubtasks(subtasks.filter(s => s.id !== subtask.id))}
                        className="p-1.5 text-zinc-600 hover:text-red-400 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                  {subtasks.length === 0 && (
                    <div className="text-center py-6 border border-dashed border-zinc-800 rounded-lg text-zinc-500 text-sm">
                      No subtasks yet. Click "Add" or use AI Breakdown.
                    </div>
                  )}
                </div>
              </div>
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
                disabled={!title.trim() || isGenerating}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {task ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <SubtaskModal
        subtask={editingSubtask}
        category={category}
        isOpen={!!editingSubtask}
        onClose={() => setEditingSubtask(null)}
        onSave={(updatedSubtask) => {
          setSubtasks(subtasks.map(s => s.id === updatedSubtask.id ? updatedSubtask : s));
        }}
      />
    </>
  );
}
