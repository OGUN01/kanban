import React, { useMemo } from 'react';
import { Task, TaskStatus, STATUSES } from '../types';
import { TaskCard } from './TaskCard';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import { cn } from '../utils';
import { Plus } from 'lucide-react';

interface ColumnProps {
  status: TaskStatus;
  tasks: Task[];
  onDeleteTask: (id: string) => void;
  onEditTask: (task: Task) => void;
  onAddTask: (status: TaskStatus) => void;
}

export function Column({ status, tasks, onDeleteTask, onEditTask, onAddTask }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: {
      type: 'Column',
      status,
    },
  });

  const taskIds = useMemo(() => tasks.map((t) => t.id), [tasks]);
  const config = STATUSES[status];

  return (
    <div className="flex flex-col w-[85vw] md:w-[320px] shrink-0 h-full max-h-full">
      <div className={cn("flex items-center justify-between mb-4 pb-2 border-b-2", config.color)}>
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-zinc-100">{config.label}</h3>
          <span className="bg-zinc-800 text-zinc-400 text-xs font-medium px-2 py-0.5 rounded-full">
            {tasks.length}
          </span>
        </div>
        <button
          onClick={() => onAddTask(status)}
          className="text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 p-1 rounded transition-colors"
        >
          <Plus size={18} />
        </button>
      </div>

      <div
        ref={setNodeRef}
        className={cn(
          "flex-1 overflow-y-auto overflow-x-hidden flex flex-col gap-3 pb-4 min-h-[150px] rounded-xl transition-colors",
          isOver ? "bg-zinc-900/30" : ""
        )}
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onDelete={onDeleteTask}
              onClick={onEditTask}
            />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}
