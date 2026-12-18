
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const STORAGE = 'libra-library-v1';

const todayISO = () => new Date().toISOString().slice(0, 10);

const dateOffset = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const seed = {
  books: [
    {id:1,title:'The Great Gatsby',author:'F. Scott Fitzgerald',category:'Fiction',isbn:'9780743273565',copies:4},
    {id:2,title:'Atomic Habits',author:'James Clear',category:'Self-help',isbn:'9780735211292',copies:5},
    {id:3,title:'The Design of Everyday Things',author:'Don Norman',category:'Design',isbn:'9780465050659',copies:3},
    {id:4,title:'A Brief History of Time',author:'Stephen Hawking',category:'Science',isbn:'9780553380163',copies:2},
    {id:5,title:'Pride and Prejudice',author:'Jane Austen',category:'Fiction',isbn:'9780141439518',copies:3},
    {id:6,title:'Deep Work',author:'Cal Newport',category:'Productivity',isbn:'9781455586691',copies:4}
  ],

  members: [
    {id:1,name:'Aarav Sharma',email:'aarav@example.com',phone:'+91 98765 43210'},
    {id:2,name:'Meera Kapoor',email:'meera@example.com',phone:'+91 98765 12345'},
    {id:3,name:'Rohan Verma',email:'rohan@example.com',phone:'+91 98765 67890'}
  ],

  loans: [
    {id:1,bookId:2,memberId:1,issueDate:dateOffset(-4),dueDate:dateOffset(10),returnDate:null},
    {id:2,bookId:5,memberId:2,issueDate:dateOffset(-18),dueDate:dateOffset(-4),returnDate:null},
    {id:3,bookId:1,memberId:3,issueDate:dateOffset(-24),dueDate:dateOffset(-10),returnDate:dateOffset(-11)}
  ]
};

let data;

try {
  data = JSON.parse(localStorage.getItem(STORAGE)) || structuredClone(seed);
} catch {
  data = structuredClone(seed);
}

let modalMode = '';
let toastTimer;

const save = () => localStorage.setItem(STORAGE, JSON.stringify(data));

const esc = (v='') => String(v).replace(/[&<>"']/g, c => ({
  '&':'&amp;',
  '<':'&lt;',
  '>':'&gt;',
  '"':'&quot;',
  "'":'&#39;'
}[c]));

const bookById = id => data.books.find(b => b.id === Number(id));
const memberById = id => data.members.find(m => m.id === Number(id));
const activeLoans = () => data.loans.filter(l => !l.returnDate);
const isOverdue = l => !l.returnDate && l.dueDate < todayISO();

const fmtDate = s => new Date(s+'T00:00:00').toLocaleDateString('en-IN',{
  day:'numeric',
  month:'short',
  year:'numeric'
});

const available = book =>
  book.copies - activeLoans().filter(l => l.bookId === book.id).length;

const nextId = list => Math.max(0,...list.map(x => x.id))+1;

function notify(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'),2600);
}

// ===============================
// ISSUE SUCCESS POPUP
// ===============================

function showIssueSuccessPopup({
  bookTitle,
  memberName,
  issueDate,
  dueDate
}) {

  let popup = $('#issueSuccessPopup');

  if (!popup) {

    popup = document.createElement('div');

    popup.id = 'issueSuccessPopup';
    popup.className = 'issue-success-overlay';

    popup.innerHTML = `
      <section class="issue-success-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="issueSuccessTitle">

        <button type="button"
          class="issue-success-close"
          aria-label="Close">&times;</button>

        <div class="issue-success-icon">✓</div>

        <h2 id="issueSuccessTitle">
          Book Issued Successfully!
        </h2>

        <p class="issue-success-message">
          The book has been assigned to the selected member.
        </p>

        <div class="issue-success-details"></div>

        <button type="button" class="issue-success-done">
          Done
        </button>

      </section>
    `;

    document.body.appendChild(popup);

    const close = () => popup.classList.remove('show');

    popup.querySelector('.issue-success-close')
      .addEventListener('click', close);

    popup.querySelector('.issue-success-done')
      .addEventListener('click', close);

    popup.addEventListener('click', e => {
      if (e.target === popup) close();
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && popup.classList.contains('show')) {
        close();
      }
    });
  }

  popup.querySelector('.issue-success-details').innerHTML = `

    <div>
      <span>Book</span>
      <strong>${esc(bookTitle)}</strong>
    </div>

    <div>
      <span>Issued To</span>
      <strong>${esc(memberName)}</strong>
    </div>

    <div>
      <span>Issue Date</span>
      <strong>${fmtDate(issueDate)}</strong>
    </div>

    <div>
      <span>Due Date</span>
      <strong>${fmtDate(dueDate)}</strong>
    </div>

  `;

  popup.classList.add('show');

  popup.querySelector('.issue-success-done').focus();
}

// ===============================
// POPUP CSS
// ===============================

(function addIssuePopupStyles() {

  if ($('#issuePopupStyles')) return;

  const style = document.createElement('style');

  style.id = 'issuePopupStyles';

  style.textContent = `

    .issue-success-overlay {
      position: fixed;
      inset: 0;
      z-index: 10000;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: rgba(15,23,42,.58);
      backdrop-filter: blur(4px);
    }

    .issue-success-overlay.show {
      display: flex;
    }

    .issue-success-card {
      position: relative;
      width: min(100%,430px);
      padding: 32px;
      border-radius: 20px;
      background: #fff;
      color: #172033;
      box-shadow: 0 24px 70px rgba(0,0,0,.24);
      text-align: center;
      animation: issuePopupIn .2s ease-out;
    }

    .issue-success-close {
      position: absolute;
      top: 12px;
      right: 16px;
      border: 0;
      background: transparent;
      color: #64748b;
      font-size: 28px;
      cursor: pointer;
    }

    .issue-success-icon {
      width: 58px;
      height: 58px;
      margin: 0 auto 14px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: #dcfce7;
      color: #15803d;
      font-size: 32px;
      font-weight: 700;
    }

    .issue-success-card h2 {
      margin: 0 0 8px;
      font-size: 22px;
    }

    .issue-success-message {
      margin: 0 0 20px;
      color: #64748b;
      font-size: 14px;
    }

    .issue-success-details {
      padding: 4px 14px;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      text-align: left;
    }

    .issue-success-details div {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      padding: 11px 0;
      border-bottom: 1px solid #eef2f7;
      font-size: 13px;
    }

    .issue-success-details div:last-child {
      border-bottom: 0;
    }

    .issue-success-details span {
      color: #64748b;
    }

    .issue-success-details strong {
      text-align: right;
      overflow-wrap: anywhere;
    }

    .issue-success-done {
      width: 100%;
      margin-top: 20px;
      padding: 12px 18px;
      border: 0;
      border-radius: 10px;
      background: #2563eb;
      color: #fff;
      font-weight: 600;
      cursor: pointer;
    }

    .issue-success-done:hover {
      background: #1d4ed8;
    }

    @keyframes issuePopupIn {
      from {
        opacity: 0;
        transform: translateY(8px) scale(.98);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

  `;

  document.head.appendChild(style);

})();

// ===============================
// NAVIGATION
// ===============================

function navigate(page) {

  $$('.page').forEach(p =>
    p.classList.toggle('active',p.id === `page-${page}`)
  );

  $$('.nav-link').forEach(b =>
    b.classList.toggle('active',b.dataset.page === page)
  );

  $('#crumb').textContent = ({
    dashboard:'Dashboard',
    books:'Book collection',
    members:'Members',
    circulation:'Issue & return'
  })[page];

  $('#sidebar').classList.remove('open');

  renderAll();
}

// ===============================
// DASHBOARD
// ===============================

function renderDashboard() {

  const issued = activeLoans();
  const overdue = issued.filter(isOverdue);

  $('#statBooks').textContent =
    data.books.reduce((n,b) => n+b.copies,0);

  $('#statMembers').textContent = data.members.length;
  $('#statIssued').textContent = issued.length;
  $('#statOverdue').textContent = overdue.length;

  $('#recentActivity').innerHTML =
    data.loans.slice()
      .sort((a,b) => b.id-a.id)
      .slice(0,4)
      .map(l => {

        const b = bookById(l.bookId);
        const m = memberById(l.memberId);

        return `
          <div class="activity-item">
            <div class="activity-symbol">
              ${l.returnDate?'✓':'⇄'}
            </div>

            <div class="activity-copy">
              <strong>
                ${l.returnDate?'Book returned':'Book issued'}:
                ${esc(b?.title || 'Deleted book')}
              </strong>

              <small>
                ${esc(m?.name || 'Unknown member')}
                · ${fmtDate(l.returnDate || l.issueDate)}
              </small>
            </div>

            <span class="activity-time">
              ${l.returnDate?'Completed':isOverdue(l)?'Overdue':'Active'}
            </span>
          </div>
        `;

      }).join('') || '<div class="empty-state">No activity yet.</div>';

  $('#featuredBooks').innerHTML =
    data.books.slice(0,4).map((b,i) => `
      <div class="featured-book">
        <div class="book-cover cover-${i%4}">
          <span>${esc(b.category.toUpperCase())}</span>
          <b>${esc(b.title)}</b>
        </div>
        <small>${esc(b.author)}</small>
      </div>
    `).join('');
}

// ===============================
// BOOKS
// ===============================

function renderBooks() {

  const q = $('#bookSearch').value.toLowerCase();
  const cat = $('#categoryFilter').value;

  const categories = [...new Set(data.books.map(b => b.category))].sort();

  $('#categoryFilter').innerHTML =
    '<option value="">All categories</option>' +
    categories.map(c => `
      <option ${cat===c?'selected':''}
        value="${esc(c)}">${esc(c)}</option>
    `).join('');

  const rows = data.books.filter(b =>
    (!cat || b.category===cat) &&
    [b.title,b.author,b.category,b.isbn]
      .some(v => v.toLowerCase().includes(q))
  );

  $('#bookCount').textContent =
    `${rows.length} book${rows.length===1?'':'s'}`;

  $('#booksTable').innerHTML = rows.map(b => `
    <tr>
      <td>
        <div class="book-cell">
          <div class="mini-cover">B</div>
          <div>
            ${esc(b.title)}
            <small>by ${esc(b.author)}</small>
          </div>
        </div>
      </td>

      <td>${esc(b.category)}</td>
      <td>${esc(b.isbn||'—')}</td>

      <td>
        <span class="pill ${available(b)<=0?'unavailable':''}">
          ${available(b)} / ${b.copies} available
        </span>
      </td>

      <td>
        <div class="row-actions">
          <button class="tiny-btn" data-edit-book="${b.id}">Edit</button>
          <button class="tiny-btn" data-delete-book="${b.id}">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');

  $('#booksEmpty').classList.toggle('hidden',rows.length>0);
}

// ===============================
// MEMBERS
// ===============================

function renderMembers() {

  const q = $('#memberSearch').value.toLowerCase();

  const rows = data.members.filter(m =>
    [m.name,m.email,m.phone].some(v => v.toLowerCase().includes(q))
  );

  $('#memberCount').textContent =
    `${rows.length} member${rows.length===1?'':'s'}`;

  $('#membersTable').innerHTML = rows.map(m => {

    const count = activeLoans().filter(l => l.memberId===m.id).length;

    return `
      <tr>
        <td>
          <div class="member-cell">
            <div class="member-avatar">
              ${esc(m.name.split(' ').map(x => x[0]).slice(0,2).join('').toUpperCase())}
            </div>

            <div>
              ${esc(m.name)}
              <small>Member ID #${m.id}</small>
            </div>
          </div>
        </td>

        <td>${esc(m.email)}</td>
        <td>${esc(m.phone||'—')}</td>
        <td>${count}</td>

        <td>
          <div class="row-actions">
            <button class="tiny-btn" data-edit-member="${m.id}">Edit</button>
            <button class="tiny-btn" data-delete-member="${m.id}">Delete</button>
          </div>
        </td>
      </tr>
    `;

  }).join('');

  $('#membersEmpty').classList.toggle('hidden',rows.length>0);
}

// ===============================
// ISSUE AND RETURN
// ===============================

function renderLoans() {

  const q = $('#loanSearch').value.toLowerCase();
  const filter = $('#loanFilter').value;

  const rows = data.loans.slice()
    .sort((a,b) => b.id-a.id)
    .filter(l => {

      const b = bookById(l.bookId);
      const m = memberById(l.memberId);

      const status = l.returnDate
        ? 'returned'
        : isOverdue(l) ? 'overdue' : 'issued';

      return (filter==='all' || filter===status) &&
        [b?.title||'',m?.name||'']
          .some(v => v.toLowerCase().includes(q));

    });

  $('#loansTable').innerHTML = rows.map(l => {

    const b = bookById(l.bookId);
    const m = memberById(l.memberId);

    const status = l.returnDate
      ? 'returned'
      : isOverdue(l) ? 'overdue' : 'issued';

    return `
      <tr>
        <td>
          <div>
            ${esc(b?.title||'Deleted book')}
            <small class="muted" style="display:block;margin-top:4px">
              ${esc(m?.name||'Deleted member')}
            </small>
          </div>
        </td>

        <td>${fmtDate(l.issueDate)}</td>
        <td>${fmtDate(l.dueDate)}</td>

        <td>
          <span class="pill ${status}">
            ${status==='issued'?'Issued':status==='returned'?'Returned':'Overdue'}
          </span>
        </td>

        <td>
          <div class="row-actions">
            ${!l.returnDate
              ? `<button class="tiny-btn" data-return="${l.id}">Mark returned</button>`
              : '—'}
          </div>
        </td>
      </tr>
    `;

  }).join('');

  $('#loansEmpty').classList.toggle('hidden',rows.length>0);

  $('#circulationIssued').textContent = activeLoans().length;

  $('#circulationReturned').textContent =
    data.loans.filter(l => l.returnDate).length;

  $('#circulationOverdue').textContent =
    activeLoans().filter(isOverdue).length;
}

function renderAll() {
  renderDashboard();
  renderBooks();
  renderMembers();
  renderLoans();
}

// ===============================
// ADD / EDIT MODAL
// ===============================

function openModal(mode,record=null) {

  modalMode = mode;

  const fields = $('#modalFields');

  $('#modalTitle').textContent =
    mode==='book'
      ? (record?'Edit book':'Add a book')
      : mode==='member'
        ? (record?'Edit member':'Register member')
        : 'Issue a book';

  $('#modalSubmit').textContent =
    mode==='issue'?'Issue book':'Save details';

  if(mode==='book') {
    fields.innerHTML =
      field('title','Book title',record?.title,'text',true) +
      field('author','Author',record?.author,'text',true) +
      field('category','Category',record?.category,'text',true) +
      field('isbn','ISBN',record?.isbn||'','text',false) +
      field('copies','Total copies',record?.copies??1,'number',true);
  }

  if(mode==='member') {
    fields.innerHTML =
      field('name','Full name',record?.name,'text',true) +
      field('email','Email address',record?.email,'email',true) +
      field('phone','Phone number',record?.phone||'','tel',false,'full');
  }

  if(mode==='issue') {

    fields.innerHTML = `
      <div class="field full">
        <label for="issueBook">SELECT BOOK *</label>

        <select id="issueBook" required>
          ${data.books.filter(b => available(b)>0).map(b => `
            <option value="${b.id}">
              ${esc(b.title)} — ${available(b)} available
            </option>
          `).join('')}
        </select>
      </div>

      <div class="field full">
        <label for="issueMember">SELECT MEMBER *</label>

        <select id="issueMember" required>
          ${data.members.map(m => `
            <option value="${m.id}">${esc(m.name)}</option>
          `).join('')}
        </select>
      </div>
    ` + field('dueDate','Due date',dateOffset(14),'date',true,'full');

    if(!data.books.some(b => available(b)>0) || !data.members.length) {
      fields.innerHTML =
        '<p class="muted">You need at least one available book and one registered member before issuing.</p>';
    }
  }

  $('#modalBackdrop').classList.remove('hidden');

  $('#modalForm').dataset.recordId = record?.id || '';

  setTimeout(() => fields.querySelector('input,select')?.focus(),50);
}

function field(name,label,value='',type='text',required=false,extra='') {

  return `
    <div class="field ${extra}">
      <label for="${name}">
        ${label.toUpperCase()}${required?' *':''}
      </label>

      <input
        id="${name}"
        name="${name}"
        type="${type}"
        value="${esc(value??'')}"
        ${required?'required':''}
        ${type==='number'?'min="1"':''}
      >
    </div>
  `;
}

function closeModal() {
  $('#modalBackdrop').classList.add('hidden');
  $('#modalForm').reset();
}

// ===============================
// FORM SUBMISSION
// ===============================

$('#modalForm').addEventListener('submit',e => {

  e.preventDefault();

  const id = Number($('#modalForm').dataset.recordId);

  if(modalMode==='book') {

    const b = {
      id:id||nextId(data.books),
      title:$('#title').value.trim(),
      author:$('#author').value.trim(),
      category:$('#category').value.trim(),
      isbn:$('#isbn').value.trim(),
      copies:Number($('#copies').value)
    };

    if(id) {
      data.books = data.books.map(x => x.id===id?b:x);
    } else {
      data.books.push(b);
    }

    notify(id?'Book updated':'Book added to collection');

  } else if(modalMode==='member') {

    const m = {
      id:id||nextId(data.members),
      name:$('#name').value.trim(),
      email:$('#email').value.trim(),
      phone:$('#phone').value.trim()
    };

    if(id) {
      data.members = data.members.map(x => x.id===id?m:x);
    } else {
      data.members.push(m);
    }

    notify(id?'Member updated':'Member registered');

  } else {

    const bookId = Number($('#issueBook')?.value);
    const memberId = Number($('#issueMember')?.value);
    const dueDate = $('#dueDate')?.value;

    if(!bookId||!memberId||!dueDate) {
      notify('Please add books and members first');
      return;
    }

    if(dueDate<todayISO()) {
      notify('Due date must be today or later');
      return;
    }

    const selectedBook = bookById(bookId);
    const selectedMember = memberById(memberId);

    const issueDate = todayISO();

    data.loans.push({
      id:nextId(data.loans),
      bookId,
      memberId,
      issueDate,
      dueDate,
      returnDate:null
    });

    save();
    closeModal();
    renderAll();

    // Show success popup after issuing the book
    showIssueSuccessPopup({
      bookTitle:selectedBook.title,
      memberName:selectedMember.name,
      issueDate,
      dueDate
    });

    return;
  }

  save();
  closeModal();
  renderAll();

});

// ===============================
// DELETE RECORD
// ===============================

function deleteRecord(type,id) {

  if(type==='book' && activeLoans().some(l => l.bookId===id)) {
    notify('Return this book before deleting it');
    return;
  }

  if(type==='member' && activeLoans().some(l => l.memberId===id)) {
    notify('Member has an active issued book');
    return;
  }

  if(!confirm(`Delete this ${type}? This cannot be undone.`)) return;

  if(type==='book') {
    data.books = data.books.filter(x => x.id!==id);
  } else {
    data.members = data.members.filter(x => x.id!==id);
  }

  save();
  renderAll();

  notify(`${type==='book'?'Book':'Member'} deleted`);
}

// ===============================
// CLICK EVENTS
// ===============================

document.addEventListener('click',e => {

  const nav = e.target.closest('[data-page]');
  if(nav) navigate(nav.dataset.page);

  const go = e.target.closest('[data-go]');
  if(go) navigate(go.dataset.go);

  const editBook = e.target.closest('[data-edit-book]');
  if(editBook) openModal('book',bookById(editBook.dataset.editBook));

  const editMember = e.target.closest('[data-edit-member]');
  if(editMember) openModal('member',memberById(editMember.dataset.editMember));

  const delBook = e.target.closest('[data-delete-book]');
  if(delBook) deleteRecord('book',Number(delBook.dataset.deleteBook));

  const delMember = e.target.closest('[data-delete-member]');
  if(delMember) deleteRecord('member',Number(delMember.dataset.deleteMember));

  const ret = e.target.closest('[data-return]');

  if(ret) {
    const loan = data.loans.find(l => l.id===Number(ret.dataset.return));

    if(loan) {
      loan.returnDate = todayISO();
      save();
      renderAll();
      notify('Book marked as returned');
    }
  }

});

// ===============================
// BUTTON EVENTS
// ===============================

$('#addBookBtn').onclick =
$('#quickAdd').onclick = () => openModal('book');

$('#addMemberBtn').onclick = () => openModal('member');

$('#issueBookBtn').onclick = () => openModal('issue');

$('#closeModal').onclick =
$('#cancelModal').onclick = closeModal;

$('#modalBackdrop').addEventListener('click',e => {
  if(e.target.id==='modalBackdrop') closeModal();
});

$('#bookSearch').oninput = renderBooks;
$('#categoryFilter').onchange = renderBooks;
$('#memberSearch').oninput = renderMembers;
$('#loanSearch').oninput = renderLoans;
$('#loanFilter').onchange = renderLoans;

$('#menuToggle').onclick = () =>
  $('#sidebar').classList.toggle('open');

$('#today').textContent =
  new Date().toLocaleDateString('en-IN',{
    weekday:'short',
    day:'numeric',
    month:'short',
    year:'numeric'
  });

renderAll();
