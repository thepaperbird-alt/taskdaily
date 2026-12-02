'use client';

import { useRef, useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { addTask } from '@/actions/tasks';
import TaskItem from './TaskItem';
import { Task } from '@/lib/types';
import { useHashtagAutocomplete } from './useHashtagAutocomplete';
import HashtagDropdown from './HashtagDropdown';

import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

function SortableTaskItem({ task, disabled }: { task: Task, disabled: boolean }) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: task.id, disabled });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
        zIndex: isDragging ? 10 : 1,
        position: 'relative' as const,
        touchAction: 'none',
    };

    return (
        <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
            <TaskItem task={task} />
        </div>
    );
}

export default function TaskListClient({ tasks, allTags }: { tasks: Task[], allTags?: any[] }) {
    const formRef = useRef<HTMLFormElement>(null);
    const [inputValue, setInputValue] = useState("");
    const [orderedTasks, setOrderedTasks] = useState(tasks);
    const [isDesktop, setIsDesktop] = useState(false);

    useEffect(() => {
        setIsDesktop(window.innerWidth >= 768);
        const handleResize = () => setIsDesktop(window.innerWidth >= 768);
        window.addEventListener('resize', handleResize);

        const savedOrder = localStorage.getItem('task_order');
        if (savedOrder) {
            try {
                const orderArray = JSON.parse(savedOrder) as string[];
                const orderMap = new Map();
                orderArray.forEach((id, index) => orderMap.set(id, index));

                const sorted = [...tasks].sort((a, b) => {
                    if (a.completed && !b.completed) return 1;
                    if (!a.completed && b.completed) return -1;

                    const indexA = orderMap.has(a.id) ? orderMap.get(a.id) : -1;
                    const indexB = orderMap.has(b.id) ? orderMap.get(b.id) : -1;
                    if (indexA !== indexB) return indexA - indexB;
                    return 0;
                });
                setOrderedTasks(sorted);
            } catch (e) {
                setOrderedTasks([...tasks].sort((a, b) => {
                    if (a.completed && !b.completed) return 1;
                    if (!a.completed && b.completed) return -1;
                    return 0;
                }));
            }
        } else {
            setOrderedTasks([...tasks].sort((a, b) => {
                if (a.completed && !b.completed) return 1;
                if (!a.completed && b.completed) return -1;
                return 0;
            }));
        }

        return () => window.removeEventListener('resize', handleResize);
    }, [tasks]);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: {
                distance: 5,
            },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragEnd = (event: DragEndEvent) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            setOrderedTasks((items) => {
                const oldIndex = items.findIndex(item => item.id === active.id);
                const newIndex = items.findIndex(item => item.id === over.id);

                const newArray = arrayMove(items, oldIndex, newIndex);
                localStorage.setItem('task_order', JSON.stringify(newArray.map(t => t.id)));
                return newArray;
            });
        }
    };

    const {
        showDropdown,
        filteredTags,
        selectedIndex,
        handleKeyDown,
        handleChange,
        handleSelect,
        selectTag
    } = useHashtagAutocomplete(inputValue, setInputValue, allTags || []);

    const handleSubmit = async (formData: FormData) => {
        await addTask(formData);
        setInputValue("");
        formRef.current?.reset();
    };

    return (
        <div className="h-full flex flex-col">
            <div className="relative mb-4 shrink-0">
                <form action={handleSubmit} ref={formRef} className="flex gap-2">
                    <div className="relative flex-1">
                        <input
                            name="title"
                            type="text"
                            placeholder="Add a new task..."
                            className="input w-full text-[11px] py-2"
                            required
                            value={inputValue}
                            onChange={handleChange}
                            onKeyDown={handleKeyDown}
                            onSelect={handleSelect}
                            autoComplete="off"
                        />
                        <HashtagDropdown
                            isOpen={showDropdown}
                            tags={filteredTags}
                            selectedIndex={selectedIndex}
                            onSelect={selectTag}
                        />
                    </div>
                    <button
                        type="submit"
                        className="w-9 h-9 rounded-full bg-neutral-900 text-white dark:bg-[var(--note-yellow)] dark:text-black flex items-center justify-center shrink-0 hover:opacity-90 active:scale-95 transition-all shadow-sm cursor-pointer"
                        aria-label="Add task"
                    >
                        <Plus size={16} strokeWidth={2.3} />
                    </button>
                </form>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-1 pb-16">
                {orderedTasks.length === 0 ? (
                    <div className="text-center text-neutral-400 mt-10 text-xs font-mono">
                        No tasks yet. Add one above!
                    </div>
                ) : (
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext
                            items={orderedTasks.map(t => t.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            {orderedTasks.map((task) => (
                                <SortableTaskItem key={task.id} task={task} disabled={!isDesktop} />
                            ))}
                        </SortableContext>
                    </DndContext>
                )}
            </div>
        </div>
    );
}
