import { Outlet } from 'react-router-dom';
import { TaskProvider } from './TaskContext';

export default function TaskProviderWrapper() {
  return (
    <TaskProvider>
      <Outlet />
    </TaskProvider>
  );
}
