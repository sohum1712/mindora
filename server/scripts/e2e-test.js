require('dns').setServers(['8.8.8.8','1.1.1.1']);
const B='http://localhost:3001/api';
let pass=0,fail=0;
const ok=(n,c,x)=>{c?pass++:fail++;console.log(c?'PASS':'FAIL',n,c?'':JSON.stringify(x).slice(0,200));};
const call=async(m,p,b,t)=>{const r=await fetch(B+p,{method:m,headers:{'content-type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:b?JSON.stringify(b):undefined});const ct=r.headers.get('content-type')||'';return{s:r.status,d:ct.includes('json')?await r.json():await r.text()}};
(async()=>{
 const S=(await call('POST','/login/student',{email:'student.demo@mindora.app',password:'Demo@1234'})).d;
 const C=(await call('POST','/login/counsellor',{email:'counsellor.demo@mindora.app',password:'Demo@1234'})).d;
 ok('logins',S.token&&C.token,{S,C});
 const st=S.token,ct=C.token,sid=S.user._id,cid=C.user._id;
 // temp second student
 const tmail=`tmp${Date.now()}@test.dev`;
 const T=(await call('POST','/signup/student',{fullName:'Temp Student',email:tmail,password:'Temp@1234',consent:true,university:'U',department:'D',yearOfStudy:'1st-year',preferredLanguage:'English'})).d;
 const tt=T.token,tid=T.user._id;

 // ---- profile
 let r=await call('GET','/me',null,st);ok('GET /me',r.s===200&&r.d.email==='student.demo@mindora.app'&&!r.d.password,r);
 r=await call('PUT','/me',{bio:'Hello there',location:'Pune',website:'example.com',phone:'+91 98765 43210'},st);ok('student profile update',r.s===200&&r.d.bio==='Hello there'&&r.d.location==='Pune',r);
 r=await call('PUT','/me',{fullName:'A'},st);ok('invalid name 400',r.s===400&&r.d.field==='fullName',r);
 r=await call('PUT','/me',{phone:'abc'},st);ok('invalid phone 400',r.s===400,r);
 r=await call('PUT','/me',{preferences:{notifications:{email:false},appearance:{fontSize:18}}},st);ok('prefs saved',r.s===200&&r.d.preferences.notifications.email===false&&r.d.preferences.appearance.fontSize===18,r);
 r=await call('GET','/me',null,st);ok('prefs persisted',r.d.preferences.appearance.fontSize===18&&r.d.bio==='Hello there',r.d.preferences);
 r=await call('PUT','/me',{preferences:{appearance:{fontSize:16}},bio:''},st);
 r=await call('PUT','/me',{specialization:'Anxiety, Exam stress, Sleep, Burnout',workStart:9,workEnd:18,workingDays:[1,2,3,4,5,6],slotMinutes:50,bio:'Clinical psychologist'},ct);ok('counsellor profile+availability',r.s===200&&r.d.workStart===9&&r.d.workingDays.length===6,r);
 r=await call('PUT','/me',{workStart:15,workEnd:10},ct);ok('bad hours 400',r.s===400,r);
 r=await call('PUT','/me/password',{currentPassword:'nope',newPassword:'New@12345'},tt);ok('wrong current pw 400',r.s===400&&r.d.field==='currentPassword',r);
 r=await call('PUT','/me/password',{currentPassword:'Temp@1234',newPassword:'weak'},tt);ok('weak new pw 400',r.s===400,r);
 r=await call('PUT','/me/password',{currentPassword:'Temp@1234',newPassword:'New@12345'},tt);ok('password change',r.s===200,r);
 r=await call('POST','/login/student',{email:tmail,password:'New@12345'});ok('login with new pw',r.s===200,r);
 r=await call('POST','/login/student',{email:tmail,password:'Temp@1234'});ok('old pw rejected',r.s===401,r);

 // ---- user data / streak / mood
 r=await call('PUT','/me/data/journal',{value:[{id:1,text:'day one'}]},st);ok('save journal',r.s===200,r);
 r=await call('GET','/me/data/journal',null,st);ok('load journal',r.d.value?.[0]?.text==='day one',r);
 r=await call('GET','/me/data/secret',null,st);ok('unknown key 404',r.s===404,r);
 r=await call('POST','/me/checkin',null,st);ok('checkin',r.s===200&&r.d.streak>=1,r);
 r=await call('POST','/me/mood',{score:9},st);ok('invalid mood 400',r.s===400,r);
 r=await call('POST','/me/mood',{score:4,note:'ok day'},st);ok('mood saved',r.s===201,r);
 r=await call('GET','/me/summary',null,st);ok('summary',r.s===200&&r.d.todayMood?.score===4&&r.d.journalEntries===1,r);

 // ---- counsellors & slots
 r=await call('GET','/counsellors',null,st);ok('counsellor list',r.s===200&&r.d.some(c=>c.id===cid),r);
 r=await call('GET','/counsellors?q=sleep',null,st);ok('counsellor search',r.d.some(c=>c.id===cid),r);
 r=await call('GET',`/counsellors/${cid}/slots?days=10`,null,st);const free=r.d.slots.filter(s=>s.available);ok('slots generated',r.s===200&&free.length>5,{n:r.d.slots?.length});
 const slot=free[2],slot2=free[4];
 // ---- booking
 r=await call('POST','/bookings',{counsellorId:cid,startsAt:slot.startsAt,sessionType:'Video Call',topics:['Anxiety'],message:'Exam stress'},st);ok('book slot',r.s===201&&r.d.status==='pending',r);const bid=r.d.id;
 r=await call('POST','/bookings',{counsellorId:cid,startsAt:slot.startsAt},tt);ok('double-book blocked 409',r.s===409,r);
 r=await call('POST','/bookings',{counsellorId:cid,startsAt:new Date(Date.now()-3600000).toISOString()},st);ok('past slot rejected',r.s>=400,r);
 r=await call('POST','/bookings',{counsellorId:cid,startsAt:new Date(new Date(slot2.startsAt).getTime()+7*60000).toISOString()},st);ok('off-grid time rejected',r.s===400,r);
 r=await call('POST','/bookings',{counsellorId:cid,startsAt:slot2.startsAt},ct);ok('counsellor cannot book 403',r.s===403,r);
 r=await call('GET','/notifications',null,ct);ok('counsellor notified',r.d.unread>=1&&r.d.items.some(n=>n.title==='New session request'),r.d);
 r=await call('GET','/bookings',null,ct);ok('counsellor sees request',r.d.some(b=>b.id===bid&&b.status==='pending'),r);
 r=await call('GET','/bookings',null,tt);ok('other student cannot see',!r.d.some(b=>b.id===bid),r);
 r=await call('GET',`/bookings/${bid}`,null,tt);ok('other student blocked 404',r.s===404,r);
 r=await call('PATCH',`/bookings/${bid}`,{action:'accept'},st);ok('student cannot accept 403',r.s===403,r);
 r=await call('PATCH',`/bookings/${bid}`,{action:'propose',startsAt:slot2.startsAt},ct);ok('counsellor proposes new time',r.s===200&&r.d.proposedStartsAt,r);
 r=await call('PATCH',`/bookings/${bid}`,{action:'accept-proposal'},st);ok('student accepts proposal',r.s===200&&r.d.status==='accepted'&&new Date(r.d.startsAt).getTime()===new Date(slot2.startsAt).getTime(),r);
 r=await call('GET',`/bookings/${bid}/join`,null,st);ok('join too early 409',r.s===409,r);
 r=await call('PATCH',`/bookings/${bid}`,{action:'complete'},ct);ok('cannot complete before start 409',r.s===409,r);
 r=await call('PATCH',`/bookings/${bid}`,{action:'cancel'},st);ok('student cancels',r.s===200&&r.d.status==='cancelled',r);
 r=await call('PATCH',`/bookings/${bid}`,{action:'accept'},ct);ok('accept cancelled 409',r.s===409,r);
 // booking 2: accept → decline path
 r=await call('POST','/bookings',{counsellorId:cid,startsAt:slot.startsAt},st);const b2=r.d.id;ok('rebook freed slot',r.s===201,r);
 r=await call('PATCH',`/bookings/${b2}`,{action:'decline',reason:'On leave'},ct);ok('decline',r.s===200&&r.d.status==='declined',r);
 r=await call('GET','/notifications',null,st);ok('student notified of decline',r.d.items.some(n=>n.title==='Session declined'),r.d.items.map(n=>n.title));
 // booking 3: past session lifecycle via DB
 const mongoose=require('mongoose');await mongoose.connect(require('dotenv').config({path:require('path').join(__dirname,'..','.env')}).parsed.MONGODB_URI);
 const Booking=require('../models/Booking');
 const past=await Booking.create({student:sid,counsellor:cid,studentName:'Aarav Student',counsellorName:'Dr. Meera Shah',startsAt:new Date(Date.now()-3600000),durationMinutes:50,status:'accepted',topics:['Sleep']});
 r=await call('PATCH',`/bookings/${past.id}`,{action:'complete'},ct);ok('complete started session',r.s===200&&r.d.status==='completed',r);
 r=await call('POST',`/bookings/${past.id}/review`,{rating:7},st);ok('bad rating 400',r.s===400,r);
 r=await call('POST',`/bookings/${past.id}/review`,{rating:5,review:'Very helpful'},st);ok('review',r.s===200&&r.d.rating===5,r);
 r=await call('POST',`/bookings/${past.id}/review`,{rating:4},st);ok('double review 409',r.s===409,r);
 r=await call('PATCH',`/bookings/${past.id}/notes`,{notes:'Follow up on sleep hygiene'},ct);ok('counsellor notes saved',r.s===200&&r.d.counsellorNotes.includes('sleep'),r);
 r=await call('PATCH',`/bookings/${past.id}/notes`,{notes:'x'},st);ok('student cannot write notes',r.s===403,r);
 r=await call('GET',`/counsellor/stats/${cid}`,null,ct);ok('real stats',r.s===200&&r.d.totalSessions>=1&&r.d.averageRating===5,r);
 r=await call('GET',`/counsellor/testimonials/${cid}`,null,ct);ok('real testimonials',r.d.length>=1&&r.d[0].feedback==='Very helpful',r);
 // joinable booking
 const now=await Booking.create({student:sid,counsellor:cid,studentName:'Aarav Student',counsellorName:'Dr. Meera Shah',startsAt:new Date(Date.now()+5*60000),durationMinutes:50,status:'accepted'});
 r=await call('GET',`/bookings/${now.id}/join`,null,st);ok('student can join in window',r.s===200&&r.d.room.startsWith('mindora-'),r);
 r=await call('GET',`/bookings/${now.id}/join`,null,ct);ok('counsellor can join',r.s===200,r);
 r=await call('GET',`/bookings/${now.id}/join`,null,tt);ok('outsider cannot join',r.s===404,r);
 await Booking.deleteMany({_id:{$in:[past._id,now._id]}});
 await Booking.deleteMany({student:{$in:[sid,tid]}});

 // ---- community
 r=await call('POST','/community/posts',{content:''},st);ok('empty post 400',r.s===400,r);
 r=await call('POST','/community/posts',{content:'Feeling better after a walk #selfcare #Mindfulness'},st);ok('create post + hashtags',r.s===201&&r.d.tags.includes('selfcare')&&r.d.tags.includes('mindfulness'),r);const pid=r.d.id;
 r=await call('POST',`/community/posts/${pid}/like`,null,ct);ok('like',r.d.likedByMe===true&&r.d.likeCount===1,r);
 r=await call('POST',`/community/posts/${pid}/like`,null,ct);ok('unlike',r.d.likeCount===0,r);
 r=await call('POST',`/community/posts/${pid}/like`,null,ct);
 r=await call('POST',`/community/posts/${pid}/comments`,{content:'Great to hear!'},ct);ok('comment',r.s===201&&r.d.commentCount===1,r);const cmid=r.d.comments[0].id;
 r=await call('GET','/notifications',null,st);ok('author notified of like+comment',r.d.items.some(n=>n.type==='like')&&r.d.items.some(n=>n.type==='comment'),r.d.items.map(n=>n.type));
 r=await call('GET','/community/posts?feed=all',null,tt);ok('feed visible to others',r.d.posts.some(p=>p.id===pid&&p.commentCount===1),r);
 r=await call('GET','/community/posts?tag=selfcare',null,tt);ok('tag filter',r.d.posts.every(p=>p.tags.includes('selfcare'))&&r.d.posts.length>=1,r);
 r=await call('GET','/community/posts?q=walk',null,tt);ok('search',r.d.posts.some(p=>p.id===pid),r);
 r=await call('DELETE',`/community/posts/${pid}`,null,tt);ok('cannot delete others post 403',r.s===403,r);
 r=await call('DELETE',`/community/posts/${pid}/comments/${cmid}`,null,tt);ok('cannot delete others comment 403',r.s===403,r);
 r=await call('POST','/community/follow',{role:'counsellor',id:cid},st);ok('follow',r.d.following===true,r);
 r=await call('GET','/community/posts?feed=following',null,st);ok('following feed',r.s===200,r);
 r=await call('POST','/community/follow',{role:'counsellor',id:cid},st);ok('unfollow',r.d.following===false,r);
 r=await call('POST','/community/follow',{role:'student',id:sid},st);ok('cannot follow self',r.s===400,r);
 r=await call('GET','/community/suggestions',null,st);ok('suggestions',r.s===200&&Array.isArray(r.d),r);
 r=await call('GET','/community/trending',null,st);ok('trending',r.d.some(t=>t.tag==='selfcare'),r);
 r=await call('DELETE',`/community/posts/${pid}`,null,st);ok('delete own post',r.s===200,r);

 // ---- messages
 r=await call('POST','/messages/conversations',{role:'counsellor',id:cid},st);ok('open conversation',r.s===201,r);const conv=r.d.id;
 r=await call('POST','/messages/conversations',{role:'counsellor',id:cid},st);ok('conversation reused',r.d.id===conv,r);
 r=await call('POST','/messages/conversations',{role:'student',id:sid},st);ok('cannot message self',r.s===400,r);
 r=await call('POST',`/messages/conversations/${conv}/messages`,{text:'   '},st);ok('empty message 400',r.s===400,r);
 r=await call('POST',`/messages/conversations/${conv}/messages`,{text:'Hi doctor, can we talk about sleep?'},st);ok('send message',r.s===201,r);
 r=await call('GET','/messages/conversations',null,ct);ok('counsellor sees unread',r.d[0]?.unread===1&&r.d[0].with.name==='Aarav Student',r.d);
 r=await call('GET',`/messages/conversations/${conv}/messages`,null,tt);ok('outsider blocked',r.s===404,r);
 r=await call('GET',`/messages/conversations/${conv}/messages`,null,ct);ok('read thread',r.d.messages.length===1&&r.d.messages[0].mine===false,r.d);
 r=await call('GET','/messages/unread-count',null,ct);ok('unread cleared',r.d.unread===0,r);
 r=await call('POST',`/messages/conversations/${conv}/messages`,{text:'Of course — book a session.'},ct);ok('reply',r.s===201,r);
 r=await call('GET',`/messages/conversations/${conv}/messages?after=${new Date(Date.now()-5000).toISOString()}`,null,st);ok('poll new messages',r.d.messages.length>=1,r.d);
 await mongoose.connection.collection('conversations').deleteMany({_id:new mongoose.Types.ObjectId(conv)});await mongoose.connection.collection('messages').deleteMany({conversation:new mongoose.Types.ObjectId(conv)});

 // ---- notifications
 r=await call('GET','/notifications',null,ct);const n1=r.d.items[0];
 r=await call('POST','/notifications/read-all',null,ct);ok('mark all read',r.d.unread===0,r);

 // ---- export + delete temp account
 r=await call('GET','/me/export',null,st);ok('data export',r.s===200&&r.d.profile.email==='student.demo@mindora.app'&&!r.d.profile.password,r);
 r=await call('DELETE','/me',{password:'wrong'},tt);ok('delete needs password',r.s===400,r);
 r=await call('DELETE','/me',{password:'New@12345'},tt);ok('delete account',r.s===200,r);
 r=await call('POST','/login/student',{email:tmail,password:'New@12345'});ok('deleted account cannot login',r.s===401,r);
 // cleanup demo data this test created
 await mongoose.connection.collection('userdatas').deleteMany({owner:'student:'+sid});
 await mongoose.connection.collection('notifications').deleteMany({owner:{$in:['student:'+sid,'counsellor:'+cid]}});
 await mongoose.connection.collection('posts').deleteMany({'author.id':new mongoose.Types.ObjectId(sid)});
 await mongoose.connection.collection('follows').deleteMany({follower:'student:'+sid});
 await mongoose.connection.collection('students').updateOne({_id:new mongoose.Types.ObjectId(sid)},{$set:{bio:'',location:'',website:'',phone:''}});
 console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
})().catch(e=>{console.error('ERR',e);process.exit(1)});
