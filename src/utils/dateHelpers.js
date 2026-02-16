export const formatDateHebrew = (dateStr) => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  return date.toLocaleDateString('he-IL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const formatDateInput = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toISOString().split('T')[0];
};

export const getDaysRemaining = (dateStr) => {
  if (!dateStr) return { text: '', isOverdue: false };
  const deadline = new Date(dateStr);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  deadline.setHours(0, 0, 0, 0);
  const diffDays = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return { text: `איחור ${Math.abs(diffDays)}`, isOverdue: true };
  if (diffDays === 0) return { text: 'היום', isOverdue: false };
  if (diffDays === 1) return { text: 'מחר', isOverdue: false };
  return { text: `עוד ${diffDays}`, isOverdue: false };
};
