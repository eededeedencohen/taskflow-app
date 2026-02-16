export const getTaskProgress = (task) => {
  const subs = task.subtasks || [];
  const total = subs.length;
  const done = subs.filter((s) => s.isCompleted).length;
  const progress = total > 0 ? Math.round((done / total) * 100) : 0;
  return { total, done, progress };
};

export const getIncompleteDependencies = (task, allTasks) => {
  const deps = task.dependencies || [];
  const incomplete = [];

  deps.forEach((dep) => {
    // dep can be an ObjectId string or a populated object
    const depId = typeof dep === 'object' ? dep._id : dep;
    const depTask = allTasks.find((t) => t._id === depId);
    if (!depTask) return;

    const { total, progress } = getTaskProgress(depTask);
    const isCompleted =
      (total === 0 && depTask.status === 'Completed') ||
      (progress === 100 && depTask.status === 'Completed');

    if (!isCompleted) {
      incomplete.push(`${depTask.name} (${progress}% - ${depTask.status})`);
    }
  });

  return incomplete;
};
