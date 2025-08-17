// Simple IndexedDB wrapper using promises
const DB_NAME = 'dvdCatalogDB';
const STORE = 'dvds';
let db;

function openDB(){
  return new Promise((resolve,reject)=>{
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = e => {
      db = e.target.result;
      if(!db.objectStoreNames.contains(STORE)){
        const os = db.createObjectStore(STORE, {keyPath: 'id', autoIncrement: true});
        os.createIndex('title', 'title', {unique:false});
        os.createIndex('year', 'year', {unique:false});
        os.createIndex('genre', 'genre', {unique:false});
      }
    };
    req.onsuccess = e => { db = e.target.result; resolve(db); };
    req.onerror = e => reject(e);
  });
}

function tx(storeName, mode='readonly'){ return db.transaction(storeName, mode).objectStore(storeName); }

async function addDVD(dvd){ return new Promise((res,rej)=>{ const store = tx(STORE,'readwrite'); const req=store.add(dvd); req.onsuccess=()=>res(req.result); req.onerror=()=>rej(req.error); }); }
async function getAllDVDs(){ return new Promise((res,rej)=>{ const store = tx(STORE); const req = store.getAll(); req.onsuccess=()=>res(req.result); req.onerror=()=>rej(req.error); }); }
async function updateDVD(dvd){ return new Promise((res,rej)=>{ const store = tx(STORE,'readwrite'); const req = store.put(dvd); req.onsuccess=()=>res(req.result); req.onerror=()=>rej(req.error); }); }
async function deleteDVD(id){ return new Promise((res,rej)=>{ const store = tx(STORE,'readwrite'); const req = store.delete(id); req.onsuccess=()=>res(); req.onerror=()=>rej(req.error); }); }

// Helpers
function fileToDataUrl(file){ return new Promise((res)=>{ if(!file){res(null);return;} const reader = new FileReader(); reader.onload = e => res(e.target.result); reader.readAsDataURL(file); }); }

// UI
const addBtn = document.getElementById('addBtn');
const formSection = document.getElementById('formSection');
const dvdForm = document.getElementById('dvdForm');
const cancelBtn = document.getElementById('cancelBtn');
const dvdTableBody = document.querySelector('#dvdTable tbody');
const rowTpl = document.getElementById('rowTpl');
const searchInput = document.getElementById('search');
const countSpan = document.getElementById('count');
const filterYear = document.getElementById('filterYear');
const filterGenre = document.getElementById('filterGenre');
const clearFilters = document.getElementById('clearFilters');

let editId = null;
let dvdsCache = [];

addBtn.addEventListener('click', ()=>{ formSection.classList.remove('hidden'); window.scrollTo({top:0,behavior:'smooth'}); });
cancelBtn.addEventListener('click', ()=>{ dvdForm.reset(); formSection.classList.add('hidden'); editId=null; });

dvdForm.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const f = new FormData(dvdForm);
  const coverFile = f.get('cover');
  const coverData = await fileToDataUrl(coverFile && coverFile.size ? coverFile : null);

  const dvd = {
    title: f.get('title') || '',
    genre: f.get('genre') || '',
    year: f.get('year') ? Number(f.get('year')) : null,
    actors: f.get('actors') || '',
    music: f.get('music') || '',
    length: f.get('length') ? Number(f.get('length')) : null,
    location: f.get('location') || '',
    shelf: f.get('shelf') || '',
    cover: coverData
  };

  if(editId){
    dvd.id = editId;
    await updateDVD(dvd);
    editId = null;
  } else {
    await addDVD(dvd);
  }
  dvdForm.reset();
  formSection.classList.add('hidden');
  await refresh();
});

async function refresh(){
  dvdsCache = await getAllDVDs();
  renderList(dvdsCache);
  populateFilters(dvdsCache);
}

function renderList(list){
  dvdTableBody.innerHTML = '';
  const q = searchInput.value.trim().toLowerCase();
  const fy = filterYear.value;
  const fg = filterGenre.value;
  const filtered = list.filter(d=>{
    if(fy && String(d.year)!==fy) return false;
    if(fg && d.genre!==fg) return false;
    if(!q) return true;
    return (d.title||'').toLowerCase().includes(q) ||
           (d.genre||'').toLowerCase().includes(q) ||
           (d.actors||'').toLowerCase().includes(q) ||
           (d.music||'').toLowerCase().includes(q) ||
           (d.location||'').toLowerCase().includes(q) ||
           (d.shelf||'').toLowerCase().includes(q);
  });

  countSpan.textContent = `(${filtered.length})`;

  for(const d of filtered){
    const tr = rowTpl.content.cloneNode(true);
    tr.querySelector('.coverImg').src = d.cover || '';
    tr.querySelector('.titleCell').textContent = d.title || '';
    tr.querySelector('.genreCell').textContent = d.genre || '';
    tr.querySelector('.yearCell').textContent = d.year || '';
    tr.querySelector('.actorsCell').textContent = d.actors || '';
    tr.querySelector('.musicCell').textContent = d.music || '';
    tr.querySelector('.lengthCell').textContent = d.length ? d.length + ' Min' : '';
    tr.querySelector('.locationCell').textContent = d.location || '';
    tr.querySelector('.shelfCell').textContent = d.shelf || '';
    const editBtn = tr.querySelector('.editBtn');
    const delBtn = tr.querySelector('.delBtn');
    editBtn.addEventListener('click', ()=> openEdit(d));
    delBtn.addEventListener('click', async ()=>{ if(confirm('Löschen?')){ await deleteDVD(d.id); await refresh(); } });
    dvdTableBody.appendChild(tr);
  }
}

function openEdit(d){
  editId = d.id;
  formSection.classList.remove('hidden');
  dvdForm.title.value = d.title || '';
  dvdForm.genre.value = d.genre || '';
  dvdForm.year.value = d.year || '';
  dvdForm.actors.value = d.actors || '';
  dvdForm.music.value = d.music || '';
  dvdForm.length.value = d.length || '';
  dvdForm.location.value = d.location || '';
  dvdForm.shelf.value = d.shelf || '';
  // cover can't be populated into file input due to browser security
  window.scrollTo({top:0,behavior:'smooth'});
}

searchInput.addEventListener('input', ()=> renderList(dvdsCache));
filterYear.addEventListener('change', ()=> renderList(dvdsCache));
filterGenre.addEventListener('change', ()=> renderList(dvdsCache));
clearFilters.addEventListener('click', ()=> { filterYear.value=''; filterGenre.value=''; renderList(dvdsCache); });

function populateFilters(list){
  const years = Array.from(new Set(list.map(d=>d.year).filter(Boolean))).sort((a,b)=>b-a);
  const genres = Array.from(new Set(list.map(d=>d.genre||'').filter(Boolean))).sort();
  filterYear.innerHTML = '<option value=\"\">Alle Jahre</option>' + years.map(y=>`<option value=\"${y}\">${y}</option>`).join('');
  filterGenre.innerHTML = '<option value=\"\">Alle Genres</option>' + genres.map(g=>`<option value=\"${g}\">${g}</option>`).join('');
}

// Initialize
(async ()=>{
  await openDB();
  await refresh();
})();
