export type Booking = {
  id: string; studentId: string; counsellorId: string; studentName: string; counsellorName: string;
  startsAt: string; durationMinutes: number; sessionType: 'Video Call' | 'Voice Call' | 'Chat';
  topics: string[]; message: string; status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed';
  proposedStartsAt: string | null; declineReason: string; counsellorNotes: string;
  rating: number | null; review: string; createdAt: string; canJoin: boolean; joinOpensAt: string;
};

export const statusStyle: Record<Booking['status'], string> = {
  pending: 'bg-[#FFF3C4]', accepted: 'bg-[#C6F135]', completed: 'bg-[#E4E0FF]', cancelled: 'bg-white', declined: 'bg-[#E5484D]/15',
};
export const statusLabel: Record<Booking['status'], string> = {
  pending: 'Awaiting confirmation', accepted: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled', declined: 'Declined',
};
