import { createContext, useState, useCallback, useEffect } from 'react';
import * as taskApi from '../api/taskApi';
import { useAuth } from '../hooks/useAuth';

export const TaskContext = createContext();

export function TaskProvider({ children }) {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchTasks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await taskApi.getTasks();
      setTasks(data);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks');
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // --- Awaited operations (need server response) ---

  const createTask = useCallback(async (taskData) => {
    const newTask = await taskApi.createTask(taskData);
    setTasks((prev) => [...prev, newTask]);
    return newTask;
  }, []);

  const updateTask = useCallback(async (id, taskData) => {
    const updated = await taskApi.updateTask(id, taskData);
    setTasks((prev) => prev.map((t) => (t._id === id ? updated : t)));
    return updated;
  }, []);

  const deleteTask = useCallback(async (id) => {
    await taskApi.deleteTask(id);
    setTasks((prev) => {
      const filtered = prev.filter((t) => t._id !== id);
      // Remove deleted task from all dependencies
      return filtered.map((t) => ({
        ...t,
        dependencies: (t.dependencies || []).filter((d) => {
          const depId = typeof d === 'object' ? d._id : d;
          return depId !== id;
        }),
      }));
    });
  }, []);

  const toggleSubtask = useCallback(async (taskId, subtaskId) => {
    const updated = await taskApi.toggleSubtask(taskId, subtaskId);
    setTasks((prev) => prev.map((t) => (t._id === taskId ? updated : t)));
    return updated;
  }, []);

  // --- Fire-and-forget operations (update context immediately, send to server in background) ---

  const updatePosition = useCallback((taskId, x, y) => {
    setTasks((prev) =>
      prev.map((t) =>
        t._id === taskId ? { ...t, position: { x, y } } : t
      )
    );
    // Fire-and-forget
    taskApi.updatePosition(taskId, x, y).catch(() => {});
  }, []);

  const bulkUpdatePositions = useCallback((positions) => {
    setTasks((prev) =>
      prev.map((t) => {
        const pos = positions.find((p) => p.id === t._id);
        return pos ? { ...t, position: { x: pos.x, y: pos.y } } : t;
      })
    );
    // Fire-and-forget
    taskApi.bulkUpdatePositions(positions).catch(() => {});
  }, []);

  const addDependency = useCallback((taskId, dependencyId) => {
    // Update context immediately
    setTasks((prev) =>
      prev.map((t) => {
        if (t._id !== taskId) return t;
        const deps = t.dependencies || [];
        const alreadyExists = deps.some((d) => {
          const id = typeof d === 'object' ? d._id : d;
          return id === dependencyId;
        });
        if (alreadyExists) return t;
        return { ...t, dependencies: [...deps, dependencyId] };
      })
    );
    // Fire-and-forget
    taskApi.addDependency(taskId, dependencyId).catch(() => {});
  }, []);

  const removeDependency = useCallback((taskId, depId) => {
    // Update context immediately
    setTasks((prev) =>
      prev.map((t) => {
        if (t._id !== taskId) return t;
        return {
          ...t,
          dependencies: (t.dependencies || []).filter((d) => {
            const id = typeof d === 'object' ? d._id : d;
            return id !== depId;
          }),
        };
      })
    );
    // Fire-and-forget
    taskApi.removeDependency(taskId, depId).catch(() => {});
  }, []);

  // --- Modal ---

  const openModal = useCallback((taskId) => {
    setSelectedTaskId(taskId);
    setIsModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setSelectedTaskId(null);
    setIsModalOpen(false);
  }, []);

  return (
    <TaskContext.Provider
      value={{
        tasks,
        loading,
        error,
        selectedTaskId,
        isModalOpen,
        fetchTasks,
        createTask,
        updateTask,
        deleteTask,
        toggleSubtask,
        updatePosition,
        bulkUpdatePositions,
        addDependency,
        removeDependency,
        openModal,
        closeModal,
      }}
    >
      {children}
    </TaskContext.Provider>
  );
}
