import { KanbanBoard } from './components/KanbanBoard';
import { Toaster, toast } from 'sonner';
import { Trash2 } from 'lucide-react';

export default function App() {
  const handleDeleteAll = async () => {
    if (!window.confirm('Are you sure you want to delete ALL tasks? This cannot be undone.')) return;
    try {
      const res = await fetch('/api/tasks', { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete tasks');
      // We need to trigger a re-fetch in KanbanBoard, but since state is in KanbanBoard,
      // the easiest way without lifting state is to just reload the page or use a custom event.
      // Reloading is simple and effective for a "clear all" action.
      window.location.reload();
    } catch (error) {
      toast.error('Failed to delete all tasks');
    }
  };

  return (
    <div className="min-h-[100dvh] bg-zinc-950 text-zinc-100 font-sans">
      <Toaster theme="dark" position="bottom-center" />
      <header className="border-b border-zinc-800 bg-zinc-950/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-indigo-500 flex items-center justify-center font-bold text-white text-sm sm:text-base">
              CK
            </div>
            <h1 className="font-semibold text-base sm:text-lg tracking-tight">Creator Kanban</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm text-zinc-400 font-medium hidden sm:block">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </div>
            <button 
              onClick={handleDeleteAll}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-400 bg-red-500/10 hover:bg-red-500/20 rounded-lg transition-colors"
              title="Delete All Tasks"
            >
              <Trash2 size={14} />
              <span className="hidden sm:inline">Clear All</span>
            </button>
          </div>
        </div>
      </header>
      
      <main className="max-w-7xl mx-auto h-[calc(100dvh-3.5rem)] sm:h-[calc(100dvh-4rem)]">
        <KanbanBoard />
      </main>
    </div>
  );
}
