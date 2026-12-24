import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Hash, Heart, Loader2, MessageCircle, MessageSquare, Search, Send, Trash2, TrendingUp, UserPlus, Users, X } from 'lucide-react';
import { toast } from 'sonner';
import Navigation from '@/components/Navigation';
import PageLoading, { ErrorBox } from '@/components/PageSkeleton';
import { api, apiMessage } from '@/utils/api';
import { useAuth } from '@/hooks/useAuth';
import { initials } from '@/utils/format';

type Author = { id: string; role: 'student' | 'counsellor'; name: string };
type Comment = { id: string; author: Author; content: string; createdAt: string };
type Post = { id: string; author: Author; content: string; tags: string[]; createdAt: string; likeCount: number; likedByMe: boolean; commentCount: number; comments: Comment[]; mine: boolean };
type Person = Author & { subtitle: string };

const ago = (iso: string) => {
  const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)}m`; if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

const Avatar = ({ a, size = 44 }: { a: Author; size?: number }) => (
  <span style={{ width: size, height: size }} className={`grid shrink-0 place-items-center rounded-xl text-sm font-extrabold ${a.role === 'counsellor' ? 'bg-[#7C5CFC] text-white' : 'bg-[#C6F135] text-[#121214]'}`}>{initials(a.name)}</span>
);

function Content({ text, onTag }: { text: string; onTag: (t: string) => void }) {
  return (
    <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
      {text.split(/(#[\p{L}\p{N}_]{2,30})/gu).map((part, i) =>
        part.startsWith('#') ? <button key={i} onClick={() => onTag(part.slice(1).toLowerCase())} className="font-bold text-[#7C5CFC] hover:underline">{part}</button> : <span key={i}>{part}</span>)}
    </p>
  );
}

export default function Community() {
  const navigate = useNavigate();
  const { userId, role } = useAuth();
  const [feed, setFeed] = useState<'all' | 'following'>('all');
  const [tag, setTag] = useState('');
  const [q, setQ] = useState('');
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [cdraft, setCdraft] = useState<Record<string, string>>({});
  const [trending, setTrending] = useState<{ tag: string; posts: number }[]>([]);
  const [suggestions, setSuggestions] = useState<Person[]>([]);
  const [followed, setFollowed] = useState<Set<string>>(new Set());

  const loadFeed = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get('/community/posts', { params: { feed, tag: tag || undefined, q: q || undefined, limit: 15 } });
      setPosts(data.posts); setHasMore(data.hasMore);
    } catch (e) { setError(apiMessage(e, 'Could not load the community feed')); }
  }, [feed, tag, q]);

  const loadSide = useCallback(async () => {
    try {
      const [t, s] = await Promise.all([api.get('/community/trending'), api.get('/community/suggestions')]);
      setTrending(t.data); setSuggestions(s.data);
    } catch { /* side rail is optional */ }
  }, []);

  useEffect(() => { const t = setTimeout(loadFeed, q ? 300 : 0); return () => clearTimeout(t); }, [loadFeed, q]);
  useEffect(() => { loadSide(); }, [loadSide]);

  const loadMore = async () => {
    if (!posts?.length) return;
    setLoadingMore(true);
    try {
      const { data } = await api.get('/community/posts', { params: { feed, tag: tag || undefined, q: q || undefined, limit: 15, before: posts[posts.length - 1].createdAt } });
      setPosts((p) => [...(p || []), ...data.posts]); setHasMore(data.hasMore);
    } catch (e) { toast.error(apiMessage(e)); } finally { setLoadingMore(false); }
  };

  const replace = (p: Post) => setPosts((list) => (list || []).map((x) => (x.id === p.id ? p : x)));

  const publish = async () => {
    const content = draft.trim();
    if (!content) { toast.error('Write something to share first'); return; }
    setPosting(true);
    try {
      const { data } = await api.post('/community/posts', { content });
      setPosts((p) => [data, ...(p || [])]); setDraft(''); toast.success('Posted!'); loadSide();
    } catch (e) { toast.error(apiMessage(e)); } finally { setPosting(false); }
  };

  const like = async (p: Post) => {
    replace({ ...p, likedByMe: !p.likedByMe, likeCount: p.likeCount + (p.likedByMe ? -1 : 1) });
    try { const { data } = await api.post(`/community/posts/${p.id}/like`); replace({ ...p, likedByMe: data.likedByMe, likeCount: data.likeCount }); }
    catch (e) { replace(p); toast.error(apiMessage(e)); }
  };

  const comment = async (p: Post) => {
    const content = (cdraft[p.id] || '').trim();
    if (!content) return;
    try { const { data } = await api.post(`/community/posts/${p.id}/comments`, { content }); replace(data); setCdraft((d) => ({ ...d, [p.id]: '' })); }
    catch (e) { toast.error(apiMessage(e)); }
  };

  const delComment = async (p: Post, c: Comment) => {
    try { const { data } = await api.delete(`/community/posts/${p.id}/comments/${c.id}`); replace(data); } catch (e) { toast.error(apiMessage(e)); }
  };

  const delPost = async (p: Post) => {
    if (!window.confirm('Delete this post?')) return;
    try { await api.delete(`/community/posts/${p.id}`); setPosts((l) => (l || []).filter((x) => x.id !== p.id)); toast.success('Post deleted'); loadSide(); }
    catch (e) { toast.error(apiMessage(e)); }
  };

  const follow = async (u: Person) => {
    try {
      const { data } = await api.post('/community/follow', { role: u.role, id: u.id });
      setFollowed((s) => { const n = new Set(s); const k = `${u.role}:${u.id}`; if (data.following) n.add(k); else n.delete(k); return n; });
      toast.success(data.following ? `Following ${u.name}` : `Unfollowed ${u.name}`);
      if (feed === 'following') loadFeed();
    } catch (e) { toast.error(apiMessage(e)); }
  };

  const message = (a: Author) => navigate(`/chats?to=${a.role}:${a.id}`);
  const isMe = (a: Author) => a.id === userId && a.role === role;
  const filters = useMemo(() => [tag && `#${tag}`, q && `“${q}”`].filter(Boolean) as string[], [tag, q]);

  return (
    <div className="min-h-screen bg-[#EBE8FF]">
      <Navigation />
      <div className="m-panel">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div><h1 className="m-title">Community</h1><p className="mt-2 text-[#121214]/60">Share, support and learn together. Be kind — you’re talking to real people.</p></div>
          <div className="flex w-fit gap-1 rounded-full border-[1.5px] border-[#121214] bg-white p-1">
            {([['all', 'For you', Users], ['following', 'Following', UserPlus]] as const).map(([id, label, Icon]) => (
              <button key={id} onClick={() => setFeed(id)} className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${feed === id ? 'bg-[#121214] text-white' : 'hover:bg-[#ECE8FF]'}`}><Icon className="h-4 w-4" /> {label}</button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-5">
            {/* Composer */}
            <div className="m-card p-4">
              <div className="flex gap-3">
                <Avatar a={{ id: userId, role: role || 'student', name: JSON.parse(localStorage.getItem('user') || '{}').fullName || 'Me' }} />
                <div className="flex-1">
                  <textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} rows={3} placeholder="What’s on your mind? Use #hashtags to join a topic."
                    className="w-full resize-none rounded-xl border-[1.5px] border-[#121214]/20 p-3 text-sm focus:border-[#7C5CFC] focus:outline-none" />
                  <div className="mt-2 flex items-center justify-between"><span className={`text-xs ${draft.length > 900 ? 'text-[#E5484D]' : 'text-[#121214]/40'}`}>{draft.length}/1000</span>
                    <button onClick={publish} disabled={posting || !draft.trim()} className="flex items-center gap-2 rounded-full bg-[#121214] px-6 py-2.5 text-sm font-bold text-white hover:bg-black disabled:opacity-40">{posting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />} Post</button></div>
                </div>
              </div>
            </div>

            {filters.length > 0 && (
              <div className="flex items-center gap-2 text-sm"><span className="text-[#121214]/50">Filtering by</span>{filters.map((f) => <span key={f} className="rounded-full bg-[#C6F135] px-3 py-1 font-bold">{f}</span>)}
                <button onClick={() => { setTag(''); setQ(''); }} className="flex items-center gap-1 font-bold text-[#7C5CFC]"><X size={14} /> Clear</button></div>
            )}

            {error ? <ErrorBox message={error} onRetry={loadFeed} /> : !posts ? <PageLoading label="Loading posts…" /> : posts.length === 0 ? (
              <div className="m-card p-10 text-center text-[#121214]/60"><MessageCircle className="mx-auto mb-3" size={40} /><p className="font-bold text-[#121214]">{feed === 'following' ? 'Nothing from people you follow yet' : 'No posts yet'}</p><p className="text-sm">{feed === 'following' ? 'Follow people from “Who to follow” to fill this feed.' : 'Be the first to share something.'}</p></div>
            ) : posts.map((p) => (
              <motion.article layout key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="m-card p-5">
                <div className="flex items-start gap-3">
                  <Avatar a={p.author} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="font-extrabold">{p.author.name}</span>
                      {p.author.role === 'counsellor' && <span className="rounded-full bg-[#7C5CFC] px-2 py-0.5 text-[10px] font-bold text-white">Counsellor</span>}
                      <span className="text-xs text-[#121214]/40">· {ago(p.createdAt)}</span></div>
                    <div className="mt-2"><Content text={p.content} onTag={setTag} /></div>
                    <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-bold">
                      <button onClick={() => like(p)} aria-pressed={p.likedByMe} className={`flex items-center gap-1.5 rounded-full border-[1.5px] px-3.5 py-1.5 transition ${p.likedByMe ? 'border-[#E5484D] bg-[#E5484D]/10 text-[#E5484D]' : 'border-[#121214]/20 hover:border-[#121214]'}`}><Heart size={15} fill={p.likedByMe ? 'currentColor' : 'none'} /> {p.likeCount}</button>
                      <button onClick={() => setOpen((o) => ({ ...o, [p.id]: !o[p.id] }))} className="flex items-center gap-1.5 rounded-full border-[1.5px] border-[#121214]/20 px-3.5 py-1.5 hover:border-[#121214]"><MessageCircle size={15} /> {p.commentCount}</button>
                      {!isMe(p.author) && <button onClick={() => message(p.author)} className="flex items-center gap-1.5 rounded-full border-[1.5px] border-[#121214]/20 px-3.5 py-1.5 hover:border-[#121214]"><MessageSquare size={15} /> Message</button>}
                      {p.mine && <button onClick={() => delPost(p)} aria-label="Delete post" className="ml-auto grid h-8 w-8 place-items-center rounded-full text-[#121214]/40 hover:bg-[#E5484D]/10 hover:text-[#E5484D]"><Trash2 size={15} /></button>}
                    </div>

                    {open[p.id] && (
                      <div className="mt-4 space-y-3 border-t border-[#121214]/10 pt-4">
                        {p.comments.map((c) => (
                          <div key={c.id} className="flex gap-2.5">
                            <Avatar a={c.author} size={32} />
                            <div className="min-w-0 flex-1 rounded-2xl bg-[#F3F0FF] px-3.5 py-2"><div className="flex items-center gap-2 text-xs"><b>{c.author.name}</b><span className="text-[#121214]/40">{ago(c.createdAt)}</span>
                              {(isMe(c.author) || p.mine) && <button onClick={() => delComment(p, c)} aria-label="Delete comment" className="ml-auto text-[#121214]/30 hover:text-[#E5484D]"><Trash2 size={12} /></button>}</div>
                              <p className="mt-0.5 whitespace-pre-wrap break-words text-sm">{c.content}</p></div>
                          </div>
                        ))}
                        <form onSubmit={(e) => { e.preventDefault(); comment(p); }} className="flex gap-2">
                          <input value={cdraft[p.id] || ''} onChange={(e) => setCdraft((d) => ({ ...d, [p.id]: e.target.value }))} maxLength={500} placeholder="Write a comment…" className="flex-1 rounded-full border-[1.5px] border-[#121214]/20 px-4 py-2 text-sm focus:border-[#7C5CFC] focus:outline-none" />
                          <button type="submit" disabled={!(cdraft[p.id] || '').trim()} aria-label="Send comment" className="grid h-10 w-10 place-items-center rounded-full bg-[#121214] text-white disabled:opacity-40"><Send size={15} /></button>
                        </form>
                      </div>
                    )}
                  </div>
                </div>
              </motion.article>
            ))}
            {hasMore && <button onClick={loadMore} disabled={loadingMore} className="mx-auto flex items-center gap-2 rounded-full border-[1.5px] border-[#121214] bg-white px-6 py-3 text-sm font-bold hover:bg-[#C6F135]">{loadingMore && <Loader2 size={15} className="animate-spin" />} Load more</button>}
          </div>

          {/* Right rail */}
          <aside className="space-y-5">
            <div className="relative"><Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#121214]/40" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search posts or people" className="w-full rounded-full border-[1.5px] border-[#121214] bg-white py-3 pl-11 pr-4 text-sm focus:outline-none focus:ring-4 focus:ring-[#7C5CFC]/15" /></div>
            <div className="m-card p-5">
              <h2 className="mb-3 flex items-center gap-2 font-extrabold"><UserPlus size={18} className="text-[#7C5CFC]" /> Who to follow</h2>
              {suggestions.length === 0 ? <p className="text-sm text-[#121214]/50">You’re following everyone for now.</p> : suggestions.map((u) => {
                const f = followed.has(`${u.role}:${u.id}`);
                return (
                  <div key={`${u.role}:${u.id}`} className="flex items-center gap-3 py-2">
                    <Avatar a={u} size={40} /><div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{u.name}</div><div className="truncate text-xs text-[#121214]/50">{u.subtitle}</div></div>
                    <button onClick={() => follow(u)} className={`rounded-full border-[1.5px] border-[#121214] px-3.5 py-1.5 text-xs font-bold ${f ? 'bg-[#C6F135]' : 'bg-white hover:bg-[#C6F135]'}`}>{f ? 'Following' : 'Follow'}</button>
                  </div>
                );
              })}
            </div>
            <div className="m-card p-5">
              <h2 className="mb-3 flex items-center gap-2 font-extrabold"><TrendingUp size={18} className="text-[#7C5CFC]" /> Trending</h2>
              {trending.length === 0 ? <p className="text-sm text-[#121214]/50">Topics appear here once people start using hashtags.</p> : trending.map((t) => (
                <button key={t.tag} onClick={() => setTag(t.tag)} className="flex w-full items-center justify-between rounded-xl px-2 py-2 text-left hover:bg-[#F3F0FF]"><span className="flex items-center gap-1.5 font-bold"><Hash size={14} className="text-[#7C5CFC]" />{t.tag}</span><span className="text-xs text-[#121214]/45">{t.posts} post{t.posts > 1 ? 's' : ''}</span></button>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
