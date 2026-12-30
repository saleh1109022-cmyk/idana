(() => {
  firebase.initializeApp(firebaseConfig);
  const auth = firebase.auth(), fs = firebase.firestore();
  const ready = new Promise(res => auth.onAuthStateChanged(u => u ? res(u) : auth.signInAnonymously()
    .catch(() => document.getElementById('msg').textContent = 'تعذر الاتصال، راجع إعدادات Firebase.')));
  const snap = d => ({ id: d.id, exists: d.exists, data: () => d.data() });
  // إذا انرفضت القراءة (قبل القبول) نرجع فاضي ونعيد المحاولة
  const listen = (ref, ok, empty) => {
    const go = () => ref.onSnapshot(ok, () => { ok(empty); setTimeout(go, 5000); });
    go();
  };
  const db = {
    doc: p => { const r = fs.doc(p); return {
      set: v => r.set(v), delete: () => r.delete(),
      onSnapshot: f => listen(r, d => f(d.data ? snap(d) : d), { exists: false }) }; },
    collection: c => ({ onSnapshot: f => listen(fs.collection(c), q => f({ docs: q.docs.map(snap) }), { docs: [] }) })
  };
  const isOwner = async () => (await ready).uid === OWNER_UID;
  // المشرف: القواعد ما تسمح له يقرأ هذا المسار إلا إذا كان المالك أو مشرف
  const canEdit = async () => {
    const uid = (await ready).uid;
    return uid === OWNER_UID || fs.doc('data/users/' + uid + '/code').get().then(() => true, () => false);
  };
  const user = { id: async () => (await ready).uid, isOwner, canEdit };
  window.claude = { use: async n => { await ready; return n === 'db' ? db : user; } };
  window.adminLogin = () => auth.signInWithEmailAndPassword(
    document.getElementById('mail').value.trim(), document.getElementById('pass').value)
    .then(() => location.reload())
    .catch(() => document.getElementById('adminMsg').textContent = 'الإيميل أو كلمة السر غلط.');
})();
