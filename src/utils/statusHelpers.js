export const statusColors = {
  Completed: { bg: '#22c55e', border: '#22c55e', text: '#4ade80' },
  'In Progress': { bg: '#f97316', border: '#f97316', text: '#facc15' },
  Stuck: { bg: '#ef4444', border: '#ef4444', text: '#f87171' },
  Pending: { bg: '#6366f1', border: '#6366f1', text: '#94a3b8' },
};

export const translateStatus = (status) => {
  switch (status) {
    case 'Completed': return 'הושלם';
    case 'In Progress': return 'בביצוע';
    case 'Stuck': return 'תקוע';
    default: return 'ממתין';
  }
};

export const getStatusColor = (status) => {
  return statusColors[status] || statusColors.Pending;
};
