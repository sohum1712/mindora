import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import StudentDashboard, { StudentSummary } from '@/components/StudentDashboard';
import CounsellorDashboard from '@/components/CounsellorDashboard';
import { useTavus } from '@/contexts/TavusContext';
import { api, apiMessage } from '@/utils/api';
import { updateStoredUser, useAuth } from '@/hooks/useAuth';

export default function Dashboard() {
  const navigate = useNavigate();
  const { role, user, userId } = useAuth();
  const { createConversation } = useTavus();
  const [starting, setStarting] = useState(false);

  // ── Student ──
  const [summary, setSummary] = useState<StudentSummary | null>(null);
  // ── Counsellor ──
  const [profile, setProfile] = useState<any>(user);
  const [stats, setStats] = useState<any>(null);
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadStudent = useCallback(async () => {
    try {
      await api.post('/me/checkin').catch(() => undefined); // records today's activity for the streak
      const { data } = await api.get('/me/summary');
      setSummary(data);
    } catch (e) { toast.error(apiMessage(e, 'Could not load your dashboard')); }
    finally { setLoading(false); }
  }, []);

  const loadCounsellor = useCallback(async () => {
    if (!userId) return;
    try {
      const [p, s, t, r] = await Promise.all([
        api.get('/me'), api.get(`/counsellor/stats/${userId}`),
        api.get(`/counsellor/testimonials/${userId}`), api.get(`/counsellor/sessions/${userId}`),
      ]);
      setProfile(p.data); setStats(s.data); setTestimonials(t.data); setSessions(r.data);
      updateStoredUser({ fullName: p.data.fullName });
    } catch (e) { toast.error(apiMessage(e, 'Could not load your dashboard')); }
    finally { setLoading(false); }
  }, [userId]);

  useEffect(() => { if (role === 'counsellor') loadCounsellor(); else loadStudent(); }, [role, loadStudent, loadCounsellor]);

  const startSession = async () => {
    setStarting(true);
    try {
      const { conversation_url } = await createConversation();
      navigate(`/session?url=${encodeURIComponent(conversation_url)}`);
    } catch (e) { toast.error(apiMessage(e, 'Could not start the session. Please try again.')); }
    finally { setStarting(false); }
  };

  const saveMood = async (score: number) => {
    try { await api.post('/me/mood', { score }); toast.success('Mood saved'); await loadStudent(); }
    catch (e) { toast.error(apiMessage(e)); }
  };

  if (role === 'counsellor') {
    return <CounsellorDashboard user={profile} stats={stats} testimonials={testimonials} sessions={sessions} loading={loading} />;
  }
  return <StudentDashboard name={String(user?.fullName || '')} summary={summary} loading={loading} starting={starting} onStartSession={startSession} onMood={saveMood} />;
}
