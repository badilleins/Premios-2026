// Conexión con Firebase. El resto de la página solo usa lo que se exporta aquí.
const SDK = 'https://www.gstatic.com/firebasejs/12.6.0/';
const [{ initializeApp }, F, A] = await Promise.all(['app', 'firestore', 'auth'].map(m => import(`${SDK}firebase-${m}.js`)));
const app = initializeApp(window.FIREBASE), db = F.getFirestore(app), auth = A.getAuth(app);
const own = F.doc(db, 'owner', 'main');

// Todo o nada. ops: [colección, id, datos | null]
export async function commit(ops) {
  const b = F.writeBatch(db);
  for (const [c, id, d] of ops) d ? b.set(F.doc(db, c, id), d) : b.delete(F.doc(db, c, id));
  await b.commit();
}
export async function one(c, id) {
  const s = await F.getDocFromServer(F.doc(db, c, id));
  return s.exists() ? s.data() : null;
}
// Los cambios propios se esperan a que los confirme el servidor: así llegan a la vez a todos los móviles
export function watch(c, next, fail) {
  return F.onSnapshot(F.collection(db, c), { includeMetadataChanges: true }, s => {
    if (!s.metadata.hasPendingWrites && !s.metadata.fromCache) next(new Map(s.docs.map(d => [d.id, d.data()])));
  }, fail);
}
// 'out' sin sesión, 'free' nadie organiza aún, 'owner' o 'other'
async function role(u) {
  if (!u) return 'out';
  const s = await F.getDoc(own);
  return !s.exists() ? 'free' : s.data().uid === u.uid ? 'owner' : 'other';
}
export const onRole = next => A.onAuthStateChanged(auth, u => role(u).then(next, () => next('out')));
export const signIn = () => A.signInWithPopup(auth, new A.GoogleAuthProvider());
export const signOut = () => A.signOut(auth);
export const claim = () => F.setDoc(own, { uid: auth.currentUser.uid });
