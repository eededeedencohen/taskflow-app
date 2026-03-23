import Header from '../components/layout/Header';
import BoardView from '../components/board/BoardView';
import TaskModal from '../components/modal/TaskModal';

export default function BoardPage() {
  return (
    <>
      <Header />
      <BoardView />
      <TaskModal />
    </>
  );
}
