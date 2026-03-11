import React, { useState, useEffect } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragOverEvent,
  DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Task, TaskStatus, TaskCategory, STATUSES, CATEGORIES } from '../types';
import { Column } from './Column';
import { TaskCard } from './TaskCard';
import { TaskModal } from './TaskModal';
import { v4 as uuidv4 } from 'uuid';
import { Video, Code, Rocket, ClipboardList } from 'lucide-react';
import { cn } from '../utils';
import { toast } from 'sonner';

const IconMap: Record<string, React.ElementType> = {
  Video,
  Code,
  Rocket,
  ClipboardList,
};

export function KanbanBoard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>('todo');
  const [activeFilter, setActiveFilter] = useState<'all' | TaskCategory>('all');

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/tasks');
      const data = await res.json();
      setTasks(data);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const task = tasks.find((t) => t.id === active.id);
    if (task) setActiveTask(task);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const isActiveTask = active.data.current?.type === 'Task';
    const isOverTask = over.data.current?.type === 'Task';
    const isOverColumn = over.data.current?.type === 'Column';

    if (!isActiveTask) return;

    setTasks((tasks) => {
      const activeIndex = tasks.findIndex((t) => t.id === activeId);
      const activeTask = tasks[activeIndex];

      // Dropping a Task over another Task
      if (isOverTask) {
        const overIndex = tasks.findIndex((t) => t.id === overId);
        const overTask = tasks[overIndex];

        if (activeTask.status !== overTask.status) {
          activeTask.status = overTask.status;
          return arrayMove(tasks, activeIndex, overIndex);
        }

        return arrayMove(tasks, activeIndex, overIndex);
      }

      // Dropping a Task over an empty Column
      if (isOverColumn) {
        const overStatus = overId as TaskStatus;
        if (activeTask.status !== overStatus) {
          activeTask.status = overStatus;
          return arrayMove(tasks, activeIndex, activeIndex); // Just trigger re-render
        }
      }

      return tasks;
    });
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    // After state is updated by dragOver, we just need to persist the new order
    const newTasks = [...tasks];
    
    // Update positions
    const tasksToUpdate = newTasks.map((t, index) => ({
      ...t,
      position: index,
    }));
    
    setTasks(tasksToUpdate);

    // Persist to backend
    try {
      await fetch('/api/tasks/reorder/batch', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks: tasksToUpdate.map(t => ({ id: t.id, status: t.status, position: t.position }))
        }),
      });
      
      // Show a subtle toast notification when the reorder is saved successfully
      toast.success('Task order saved', {
        description: 'Your board has been updated.',
        duration: 2000,
      });
    } catch (error) {
      console.error('Failed to save reorder:', error);
      toast.error('Failed to save task order');
    }
  };

  const handleSaveTask = async (taskData: Partial<Task>) => {
    if (taskData.id) {
      // Edit
      try {
        const taskToUpdate = { ...tasks.find(t => t.id === taskData.id), ...taskData };
        await fetch(`/api/tasks/${taskData.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(taskToUpdate),
        });
        setTasks(tasks.map(t => t.id === taskData.id ? taskToUpdate as Task : t));
      } catch (error) {
        console.error('Failed to update task:', error);
      }
    } else {
      // Create
      try {
        const newTask: Task = {
          id: uuidv4(),
          title: taskData.title!,
          description: taskData.description || '',
          status: taskData.status || 'todo',
          category: taskData.category || 'engineering',
          position: tasks.length,
          estimated_time: taskData.estimated_time,
          due_date: taskData.due_date,
        };
        
        await fetch('/api/tasks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newTask),
        });
        setTasks([...tasks, newTask]);
      } catch (error) {
        console.error('Failed to create task:', error);
      }
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
      setTasks(tasks.filter(t => t.id !== id));
    } catch (error) {
      console.error('Failed to delete task:', error);
    }
  };

  const openNewTaskModal = (status: TaskStatus = 'todo') => {
    setEditingTask(null);
    setDefaultStatus(status);
    setIsModalOpen(true);
  };

  const openEditTaskModal = (task: Task) => {
    setEditingTask(task);
    setIsModalOpen(true);
  };

  const filteredTasks = tasks.filter(t => activeFilter === 'all' || t.category === activeFilter);

  return (
    <div className="h-full flex flex-col">
      <div className="px-4 sm:px-6 pt-4 sm:pt-6 flex gap-2 overflow-x-auto no-scrollbar shrink-0">
        <button
          onClick={() => setActiveFilter('all')}
          className={cn(
            "px-4 py-1.5 rounded-full text-sm font-medium border transition-colors whitespace-nowrap",
            activeFilter === 'all' 
              ? "bg-zinc-100 text-zinc-900 border-zinc-100" 
              : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-700"
          )}
        >
          All Tasks
        </button>
        {(Object.entries(CATEGORIES) as [TaskCategory, typeof CATEGORIES[TaskCategory]][]).map(([key, config]) => {
          const Icon = IconMap[config.icon];
          const isActive = activeFilter === key;
          return (
            <button
              key={key}
              onClick={() => setActiveFilter(key)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium border transition-colors whitespace-nowrap",
                isActive 
                  ? config.color.replace('/10', '/20') 
                  : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-700"
              )}
              style={isActive ? { backgroundColor: 'var(--tw-bg-opacity)' } : {}}
            >
              {Icon && <Icon size={14} />}
              {config.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-hidden snap-x snap-mandatory md:snap-none">
        <div className="h-full flex gap-4 sm:gap-6 p-4 sm:p-6 min-w-max">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            {(Object.keys(STATUSES) as TaskStatus[]).map((status) => (
              <div key={status} className="snap-center h-full">
                <Column
                  status={status}
                  tasks={filteredTasks.filter((t) => t.status === status)}
                  onDeleteTask={handleDeleteTask}
                  onEditTask={openEditTaskModal}
                  onAddTask={openNewTaskModal}
                />
              </div>
            ))}

            <DragOverlay>
              {activeTask ? (
                <TaskCard
                  task={activeTask}
                  onDelete={() => {}}
                  onClick={() => {}}
                />
              ) : null}
            </DragOverlay>
          </DndContext>
        </div>
      </div>

      <TaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTask}
        task={editingTask}
        defaultStatus={defaultStatus}
      />
    </div>
  );
}
