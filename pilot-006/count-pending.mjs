export function countPending(tasks) { return tasks.filter(task => task.done === false).length; }
