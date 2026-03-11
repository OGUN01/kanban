import React from 'react';
import { Task, TaskCategory, CATEGORIES } from '../types';
import { cn } from '../utils';
import { Video, Code, Rocket, ClipboardList, GripVertical, Trash2, Clock, Calendar, CheckSquare } from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface TaskCardProps {
  key?: React.Key;
  task: Task;
  onDelete: (id: string) => void;
  onClick: (task: Task) => void;
}

const IconMap: Record<string, React.ElementType> = {
  Video,
  Code,
  Rocket,
  ClipboardList,
};

export function TaskCard({ task, onDelete, onClick }: TaskCardProps) {
  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
    data: {
      type: 'Task',
      task,
    },
  });

  const style = {
    transition,
    transform: CSS.Transform.toString(transform),
  };

  const category = CATEGORIES[task.category];
  const Icon = IconMap[category.icon];

  const completedSubtasks = task.subtasks?.filter(st => st.completed).length || 0;
  const totalSubtasks = task.subtasks?.length || 0;

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="bg-zinc-900/50 border-2 border-indigo-500/50 rounded-xl h-[120px] opacity-50"
      />
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={() => onClick(task)}
      className={cn(
        "group relative bg-zinc-900 border border-zinc-800 rounded-xl p-4 cursor-pointer hover:border-zinc-700 transition-colors",
        "flex flex-col gap-3 shadow-sm"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-400 p-2 sm:p-1 -ml-2 rounded touch-none"
            onClick={(e) => e.stopPropagation()}
          >
            <GripVertical size={16} />
          </div>
          <span className={cn("text-xs font-medium px-2 py-1 rounded-md border flex items-center gap-1.5", category.color)}>
            {Icon && <Icon size={12} />}
            {category.label}
          </span>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(task.id);
          }}
          className="text-zinc-600 hover:text-red-400 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity p-1"
        >
          <Trash2 size={14} />
        </button>
      </div>

      <div>
        <h4 className="text-zinc-100 font-medium text-sm leading-tight mb-1">{task.title}</h4>
        {task.description && (
          <div className="text-zinc-400 text-xs line-clamp-3 markdown-preview">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{task.description}</ReactMarkdown>
          </div>
        )}
        
        {(task.estimated_time || task.due_date || totalSubtasks > 0) && (
          <div className="flex items-center flex-wrap gap-2 mt-3 text-xs text-zinc-500 font-medium">
            {totalSubtasks > 0 && (
              <div className={cn(
                "flex items-center gap-1 px-2 py-1 rounded-md",
                completedSubtasks === totalSubtasks ? "bg-emerald-500/10 text-emerald-400" : "bg-indigo-500/10 text-indigo-400"
              )}>
                <CheckSquare size={12} />
                <span>{completedSubtasks}/{totalSubtasks}</span>
              </div>
            )}
            {task.estimated_time && (
              <div className="flex items-center gap-1 bg-zinc-800/50 px-2 py-1 rounded-md">
                <Clock size={12} />
                <span>{task.estimated_time}m</span>
              </div>
            )}
            {task.due_date && (
              <div className="flex items-center gap-1 bg-zinc-800/50 px-2 py-1 rounded-md">
                <Calendar size={12} />
                <span>{new Date(task.due_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
