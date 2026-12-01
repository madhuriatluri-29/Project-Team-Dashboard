const SEED = {
 users:[
  {id:'u1',name:'Madhuri',role:'employee',team:'Project Team',title:'Team Member',email:'madhuri@placeonix.com'},
  {id:'u2',name:'Aparna',role:'employee',team:'Project Team',title:'Team Member',email:'aparna@placeonix.com'},
  {id:'u3',name:'Swapna',role:'employee',team:'Project Team',title:'Team Member',email:'swapna@placeonix.com'},
  {id:'u4',name:'Manager',role:'manager',team:'Management',title:'Project Manager',email:'manager@placeonix.com'}
 ],
 projects:[
  {id:'p1',name:'Main Project',owner:'u4',status:'In Progress',due:'2027-02-28',description:'Shared project workspace for the team. Update this description to match your project.'}
 ],
 tasks:[
  {id:'t1',title:'Review project requirements',description:'Read the project brief, list open questions and share the agreed scope.',project:'p1',assignee:'u1',creator:'u4',priority:'High',status:'In Progress',due:'2026-12-05',created:'2026-12-01',updated:'2026-12-01',progress:45,comments:1},
  {id:'t2',title:'Prepare initial implementation plan',description:'Break the project into milestones, dependencies and deliverables.',project:'p1',assignee:'u2',creator:'u4',priority:'Medium',status:'To Do',due:'2026-12-08',created:'2026-12-01',updated:'2026-12-01',progress:0,comments:0},
  {id:'t3',title:'Set up project test checklist',description:'Prepare the first test checklist and identify acceptance criteria.',project:'p1',assignee:'u3',creator:'u4',priority:'Medium',status:'To Do',due:'2026-12-10',created:'2026-12-01',updated:'2026-12-01',progress:0,comments:0}
 ],
 updates:[
  {id:'a1',user:'u1',task:'t1',text:'I have reviewed the brief and am listing the requirements that need clarification.',date:'01 Dec 2026, 10:30 AM'}
 ],
 submissions:[],
 activity:[
  {text:'Manager created the project workspace.',time:'Today'},
  {text:'Three starter tasks were assigned to the project team.',time:'Today'}
 ],
 leaves:[],
 attendance:[],
 announcements:[
  {id:'an1',title:'Welcome to the project workspace',body:'Use this dashboard to manage assigned work, post progress updates, request leave and keep the team informed.',audience:'All',author:'u4',created:'2026-12-01T08:30:00',pinned:true}
 ],
 notifications:[]
};

let db = loadDB(), currentUserId='u4', currentPage='overview', taskFilter='All', searchTerm='';
function loadDB(){
  try {
    const x = localStorage.getItem('project_team_dashboard_v2');
    const d = x ? JSON.parse(x) : JSON.parse(JSON.stringify(SEED));

    ['leaves','attendance','announcements','notifications','submissions'].forEach(k => {
      if (!Array.isArray(d[k])) {
        d[k] = JSON.parse(JSON.stringify(SEED[k]));
      }
    });

    return d;
  } catch(e) {
    return JSON.parse(JSON.stringify(SEED));
  }
}
function save(){localStorage.setItem('project_team_dashboard_v2',JSON.stringify(db))}
function user(){return db.users.find(x=>x.id===currentUserId)||db.users[0]}
function role(){return user().role}
function canManage(){return isManager()}
function isManager(){return role()==='manager'}
function visibleTasks(){if(role()==='employee')return db.tasks.filter(t=>t.assignee===currentUserId||(t.assignedTeam&&t.assignedTeam===user().team));return db.tasks}
function teams(){return [...new Set(db.users.map(u=>u.team).filter(Boolean))]}
function assignmentLabel(t){if(t.assignedTeam)return 'Team: '+t.assignedTeam;return t.assignee?person(t.assignee):'Unassigned'}
function initials(n){return n.split(' ').map(x=>x[0]).slice(0,2).join('').toUpperCase()}
function person(id){return db.users.find(u=>u.id===id)?.name||'Unassigned'}
function project(id){return db.projects.find(p=>p.id===id)?.name||'No project'}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function statusClass(s){return {'To Do':'p-todo','In Progress':'p-progress','In Review':'p-review','Completed':'p-done','Blocked':'p-blocked'}[s]||'p-todo'}
function badge(s){return `<span class="pill ${statusClass(s)}">${esc(s)}</span>`}
function todayISO(){return new Date().toISOString().slice(0,10)}
function fmtDate(s){if(!s)return '—';return new Date(s+'T00:00:00').toLocaleDateString('en-IN',{day:'2-digit',month:'short'})}
function addActivity(text){db.activity.unshift({text,time:'Just now'});db.activity=db.activity.slice(0,20);save()}
function toast(msg){const root=document.getElementById('toastRoot');root.innerHTML=`<div class="toast">${esc(msg)}</div>`;setTimeout(()=>root.innerHTML='',2600)}
function header(){const u=user();document.getElementById('sideAvatar').textContent=initials(u.name);document.getElementById('sideName').textContent=u.name;document.getElementById('sideRole').textContent=u.title;document.getElementById('topAvatar').textContent=initials(u.name);const accountSelect=document.getElementById('roleSelect');accountSelect.innerHTML=db.users.map(x=>`<option value="${x.id}">${esc(x.name)} — ${x.role==='manager'?'Manager':'Employee'}</option>`).join('');accountSelect.value=currentUserId;document.getElementById('crumbTitle').textContent=pageTitle(currentPage)}
function pageTitle(p){return {overview:'Overview',tasks:'Task management',board:'Work board',projects:'Projects',team:'Team directory',updates:'Work updates',submissions:'Work submissions',leave:'Leave management',attendance:'Attendance',approvals:'Approvals',announcements:'Announcements',notifications:'Notifications',reports:'Reports',settings:'Workspace settings'}[p]||'Overview'}
function render(){header();document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===currentPage));const c=document.getElementById('content');({overview:renderOverview,tasks:renderTasks,board:renderBoard,projects:renderProjects,team:renderTeam,updates:renderUpdates,submissions:renderSubmissions,leave:renderLeave,attendance:renderAttendance,approvals:renderApprovals,announcements:renderAnnouncements,notifications:renderNotifications,reports:renderReports,settings:renderSettings}[currentPage]||renderOverview)(c)}
function pageHead(title,sub,action=''){return `<div class="page-head"><div><h1>${title}</h1><p>${sub}</p></div>${action}</div>`}
function stat(label,num,note,ico){return `<div class="stat"><div class="stat-top"><span>${label}</span><span class="stat-icon">${ico}</span></div><div class="stat-num">${num}</div><div class="stat-note">${note}</div></div>`}
function renderOverview(c){
 const ts=visibleTasks(),done=ts.filter(t=>t.status==='Completed').length,over=ts.filter(t=>t.status!=='Completed'&&t.due<todayISO()).length,active=ts.filter(t=>t.status==='In Progress').length,review=ts.filter(t=>t.status==='In Review').length;
 const title=role()==='employee'?'My workspace':'Project overview';
 const subtitle=role()==='employee'?'Your assigned work, upcoming deadlines and recent updates.':'A complete view of project work, team activity and approvals.';
 const action=isManager()?`<button class="btn btn-primary" onclick="openTaskModal()">＋ Create task</button>`:`<button class="btn btn-light" onclick="go('tasks')">View my tasks</button>`;
 c.innerHTML=pageHead(title,subtitle,action)+`<div class="stats">${stat('Total tasks',ts.length,'Visible in your workspace','☷')}${stat('In progress',active,'Currently being worked on','◷')}${stat('Awaiting review',review,'Submitted for approval','✓')}${stat('Completed',done,'Successfully closed','▣')}</div>
 <div class="grid-main"><div><section class="panel"><div class="panel-head"><h2>${role()==='employee'?'My assigned tasks':'Priority tasks'}</h2><button class="action-link" onclick="go('tasks')">View all →</button></div><div class="task-list">${taskRows(ts.filter(t=>t.status!=='Completed').slice(0,5))||empty('No open tasks','You are all caught up.')}</div></section>
 <section class="panel"><div class="panel-head"><h2>Project progress</h2><button class="action-link" onclick="go('projects')">All projects →</button></div><div class="panel-body">${db.projects.slice(0,4).map(p=>{let x=db.tasks.filter(t=>t.project===p.id),pct=x.length?Math.round(x.reduce((a,t)=>a+t.progress,0)/x.length):0;return `<div style="margin-bottom:17px"><div style="display:flex;justify-content:space-between;margin-bottom:7px"><strong style="font-size:12px">${esc(p.name)}</strong><span class="muted" style="font-size:11px">${pct}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><div class="task-sub">${x.length} tasks · Due ${fmtDate(p.due)}</div></div>`}).join('')}</div></section></div>
 <div><section class="panel"><div class="panel-head"><h2>Recent activity</h2><span class="muted" style="font-size:10px">Latest updates</span></div><div class="panel-body"><div class="activity">${db.activity.slice(0,5).map(a=>`<div class="activity-item"><span class="activity-dot"></span><div class="activity-text">${a.text}<div class="activity-time">${esc(a.time)}</div></div></div>`).join('')}</div></div></section>
 <section class="panel"><div class="panel-head"><h2>${role()==='employee'?'My workload':'Team workload'}</h2><button class="action-link" onclick="go('team')">Directory →</button></div><div class="panel-body">${(role()==='employee'?[user()]:db.users.filter(u=>role()==='manager'||u.team===user().team)).map(u=>{let n=db.tasks.filter(t=>t.assignee===u.id&&t.status!=='Completed').length;return `<div class="team-item"><div class="avatar">${initials(u.name)}</div><div class="team-meta"><strong>${esc(u.name)}</strong><small>${esc(u.title)}</small></div><span class="team-count">${n} open</span></div>`}).join('')}</div></section></div></div>`;
}
function taskRows(arr){if(!arr.length)return '';return arr.map(t=>`<div class="task-row"><div><span class="task-title">${esc(t.title)}</span><div class="task-sub">${esc(project(t.project))} · Due ${fmtDate(t.due)}</div></div><div>${badge(t.status)}</div><div class="task-priority priority-${t.priority.toLowerCase()}">${t.priority}</div><div class="task-assignee">${esc(assignmentLabel(t))}</div></div>`).join('')}
function empty(title,msg){return `<div class="empty"><strong>${title}</strong>${msg}</div>`}
function taskTable(arr){if(!arr.length)return empty('No tasks found','Try changing your filters or create a new task.');return `<div class="table-wrap"><table class="data-table"><thead><tr><th>Task</th><th>Assigned to</th><th>Priority</th><th>Status</th><th>Due date</th><th>Action</th></tr></thead><tbody>${arr.map(t=>`<tr><td><strong>${esc(t.title)}</strong><div class="task-sub">${esc(project(t.project))}</div></td><td><div class="person"><span class="avatar">${initials(t.assignedTeam||person(t.assignee))}</span>${esc(assignmentLabel(t))}</div></td><td><span class="priority-${t.priority.toLowerCase()}">${t.priority}</span></td><td>${badge(t.status)}</td><td>${fmtDate(t.due)}</td><td><button class="action-link" onclick="openTaskDetail('${t.id}')">Open</button></td></tr>`).join('')}</tbody></table></div>`}
function renderTasks(c){let arr=visibleTasks().filter(t=>taskFilter==='All'||t.status===taskFilter).filter(t=>(t.title+' '+assignmentLabel(t)+' '+project(t.project)).toLowerCase().includes(searchTerm.toLowerCase()));c.innerHTML=pageHead('Task management','Create, assign and monitor work across your workspace.',isManager()?`<button class="btn btn-primary" onclick="openTaskModal()">＋ Create task</button>`:'')+`<section class="panel"><div class="panel-body"><div class="toolbar"><input id="taskSearch" placeholder="Search tasks or assignees..." value="${esc(searchTerm)}" oninput="searchTerm=this.value;renderTasks(document.getElementById('content'))"><select onchange="taskFilter=this.value;render()"><option>All</option>${['To Do','In Progress','In Review','Completed','Blocked'].map(s=>`<option ${taskFilter===s?'selected':''}>${s}</option>`).join('')}</select><button class="btn btn-light" onclick="taskFilter='All';searchTerm='';render()">Clear filters</button></div>${taskTable(arr)}</div></section>`}
function renderBoard(c){const statuses=['To Do','In Progress','In Review','Completed'];c.innerHTML=pageHead('Work board','A status-based view of tasks. Move work forward by updating each task.',isManager()?`<button class="btn btn-primary" onclick="openTaskModal()">＋ Create task</button>`:'')+`<div class="kanban">${statuses.map(s=>{let arr=visibleTasks().filter(t=>t.status===s);return `<div class="kanban-col"><div class="kanban-title">${s.toUpperCase()} <span>${arr.length}</span></div>${arr.map(t=>`<div class="kanban-card" onclick="openTaskDetail('${t.id}')"><small>${esc(project(t.project))}</small><strong>${esc(t.title)}</strong><small>${esc(assignmentLabel(t))} · ${fmtDate(t.due)}</small><div class="card-foot"><span class="priority-${t.priority.toLowerCase()}">${t.priority}</span><span class="muted">↗</span></div></div>`).join('')||'<div class="task-sub" style="padding:10px">No tasks</div>'}</div>`}).join('')}</div>`}
function renderProjects(c){c.innerHTML=pageHead('Projects','Track project ownership, deadlines and delivery progress.',isManager()?`<button class="btn btn-primary" onclick="openProjectModal()">＋ New project</button>`:'')+`<div class="stats">${stat('Active projects',db.projects.filter(p=>p.status==='In Progress').length,'Currently underway','▣')}${stat('Planning',db.projects.filter(p=>p.status==='Planning').length,'Not yet started','◷')}${stat('Total tasks',visibleTasks().length,'Tasks in your scope','☷')}${stat('Completed tasks',visibleTasks().filter(t=>t.status==='Completed').length,'Across visible projects','✓')}</div><div class="grid-main" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">${db.projects.map(p=>{let ts=visibleTasks().filter(t=>t.project===p.id),pct=ts.length?Math.round(ts.reduce((a,t)=>a+t.progress,0)/ts.length):0;return `<section class="panel"><div class="panel-head"><h2>${esc(p.name)}</h2>${badge(p.status==='In Progress'?'In Progress':'To Do')}</div><div class="panel-body"><p class="muted" style="font-size:12px;min-height:36px">${esc(p.description)}</p><div class="task-sub">Project owner · ${esc(person(p.owner))}</div><div style="display:flex;justify-content:space-between;margin:18px 0 7px;font-size:11px"><strong>Overall progress</strong><span>${pct}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div><div style="display:flex;justify-content:space-between;margin-top:14px;font-size:11px;color:#667085"><span>${ts.length} tasks</span><span>Due ${fmtDate(p.due)}</span></div><button class="btn btn-light" style="width:100%;justify-content:center;margin-top:16px" onclick="go('tasks');taskFilter='All'">View tasks</button></div></section>`}).join('')}</div>`}
function renderTeam(c){let people=role()==='manager'?db.users:db.users.filter(u=>u.team===user().team);c.innerHTML=pageHead('Team directory','Manage employee records, departments and workload. Managers can add employees or remove them from their current team.',role()==='manager'?`<button class="btn btn-primary" onclick="openUserModal()">＋ Add employee</button>`:'')+`<section class="panel"><div class="panel-head"><h2>${people.length} team members</h2><span class="muted" style="font-size:11px">Directory</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Employee</th><th>Role</th><th>Department</th><th>Open tasks</th><th>Completed</th><th>Email</th>${role()==='manager'?'<th>Actions</th>':''}</tr></thead><tbody>${people.map(u=>{let ts=db.tasks.filter(t=>t.assignee===u.id||t.assignedTeam===u.team);return `<tr><td><div class="person"><span class="avatar">${initials(u.name)}</span><div><strong>${esc(u.name)}</strong><div class="task-sub">${esc(u.title)}</div></div></div></td><td>${u.role==='manager'?'Manager':'Employee'}</td><td>${esc(u.team)}</td><td>${ts.filter(t=>t.status!=='Completed').length}</td><td>${ts.filter(t=>t.status==='Completed').length}</td><td>${esc(u.email)}</td>${role()==='manager'?`<td>${u.role!=='manager'&&u.team!=='Unassigned'?`<button class="action-link" style="color:var(--red)" onclick="openRemoveEmployeeModal('${u.id}')">Remove from team</button>`:'<span class="muted">—</span>'}</td>`:''}</tr>`}).join('')}</tbody></table></div></section><div class="notice">Removing someone from a team does not delete their employee record or individual task history. Their department will be changed to “Unassigned”; individually assigned tasks remain assigned to them.</div>`}
function renderUpdates(c){let updates=db.updates.filter(x=>role()==='manager'||x.user===currentUserId);c.innerHTML=pageHead('Work updates','Progress notes and delivery context shared by team members.')+`<section class="panel"><div class="panel-head"><h2>Recent progress notes</h2><span class="muted" style="font-size:11px">${updates.length} updates</span></div><div class="panel-body">${updates.map(x=>`<div class="activity-item" style="margin-bottom:20px"><div class="avatar">${initials(person(x.user))}</div><div style="flex:1"><strong style="font-size:12px">${esc(person(x.user))}</strong><span class="muted" style="font-size:10px"> · ${esc(x.date)}</span><div style="font-size:12px;margin:6px 0">${esc(x.text)}</div><div class="task-sub">Task: ${esc(db.tasks.find(t=>t.id===x.task)?.title||'Task')}</div></div></div>`).join('')||empty('No updates yet','Progress updates will appear here.')}</div></section>`}
function renderReports(c){let ts=role()==='employee'?visibleTasks():db.tasks;let total=ts.length,done=ts.filter(t=>t.status==='Completed').length,over=ts.filter(t=>t.status!=='Completed'&&t.due<todayISO()).length;let statuses=['To Do','In Progress','In Review','Completed','Blocked'];c.innerHTML=pageHead('Reports & insights','A practical snapshot of workload, delivery and task status.')+`<div class="stats">${stat('Tasks in scope',total,'Based on current access','☷')}${stat('Completion rate',total?Math.round(done/total*100)+'%':'0%','Completed tasks','✓')}${stat('Overdue tasks',over,'Past due and not completed','!')}${stat('Active work',ts.filter(t=>t.status==='In Progress').length,'Currently in progress','◷')}</div><div class="grid-main"><section class="panel"><div class="panel-head"><h2>Task status distribution</h2></div><div class="panel-body">${statuses.map(s=>{let n=ts.filter(t=>t.status===s).length,p=total?Math.round(n/total*100):0;return `<div class="bar-row"><span>${s}</span><div class="progress-track"><div class="progress-fill" style="width:${p}%"></div></div><strong>${n}</strong></div>`}).join('')}</div></section><section class="panel"><div class="panel-head"><h2>Delivery summary</h2></div><div class="panel-body"><div class="metric-row"><div class="metric"><strong>${done}</strong><span>Completed</span></div><div class="metric"><strong>${over}</strong><span>Overdue</span></div><div class="metric"><strong>${ts.filter(t=>t.status==='Blocked').length}</strong><span>Blocked</span></div></div><p class="muted" style="font-size:11px;margin-top:17px">Reports are calculated from the tasks visible to your current role. This demo uses sample data and local browser storage.</p><button class="btn btn-light" onclick="exportCSV()">Export task report (CSV)</button></div></section></div>`}
// ==========================================
// WORK SUBMISSIONS
// ==========================================

function renderSubmissions(c) {
  const list = (isManager()
    ? db.submissions
    : db.submissions.filter(s => s.user === currentUserId)
  ).slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const pending = list.filter(s => s.status === 'Pending Review').length;
  const approved = list.filter(s => s.status === 'Approved').length;
  const changes = list.filter(s => s.status === 'Changes Requested').length;

  const action = !isManager()
    ? `<button class="btn btn-primary" onclick="openSubmissionModal()">＋ Submit work</button>`
    : '';

  c.innerHTML =
    pageHead(
      'Work submissions',
      isManager()
        ? 'Review employee work, check submitted links and files, and provide feedback.'
        : 'Submit completed work and track manager feedback.',
      action
    ) +

    `<div class="stats">
      ${stat('Total submissions', list.length, 'In this workspace', '⇧')}
      ${stat('Pending review', pending, 'Waiting for manager', '◷')}
      ${stat('Approved', approved, 'Accepted submissions', '✓')}
      ${stat('Changes requested', changes, 'Resubmission required', '↻')}
    </div>

    <section class="panel">
      <div class="panel-head">
        <h2>${isManager() ? 'Employee submissions' : 'My submissions'}</h2>
        <span class="muted" style="font-size:11px">${list.length} records</span>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              ${isManager() ? '<th>Employee</th>' : ''}
              <th>Submission</th>
              <th>Task</th>
              <th>Version</th>
              <th>Submitted</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            ${list.map(s => {
              const task = db.tasks.find(t => t.id === s.task);
              const statusPill =
                s.status === 'Approved' ? 'p-done' :
                s.status === 'Changes Requested' ? 'p-blocked' :
                'p-review';

              return `
                <tr>
                  ${isManager() ? `<td>${esc(person(s.user))}</td>` : ''}
                  <td>
                    <strong>${esc(s.title)}</strong>
                    <div class="task-sub">${esc(s.notes || 'No additional notes')}</div>
                  </td>
                  <td>${esc(task?.title || 'Task unavailable')}</td>
                  <td>V${s.version}</td>
                  <td>${new Date(s.updatedAt).toLocaleDateString('en-IN')}</td>
                  <td><span class="pill ${statusPill}">${esc(s.status)}</span></td>
                  <td>
                    <button class="action-link" onclick="viewSubmission('${s.id}')">View</button>

                    ${isManager() && s.status === 'Pending Review' ? `
                      <button class="action-link" onclick="reviewSubmission('${s.id}','Approved')">Approve</button>
                      <button class="action-link" style="color:var(--red)"
                        onclick="reviewSubmission('${s.id}','Changes Requested')">Request changes</button>
                    ` : ''}

                    ${!isManager() && s.user === currentUserId && s.status === 'Changes Requested' ? `
                      <button class="action-link" onclick="openSubmissionModal('${s.id}')">Resubmit</button>
                    ` : ''}
                  </td>
                </tr>`;
            }).join('') || `
              <tr>
                <td colspan="${isManager() ? 7 : 6}">
                  ${empty('No submissions yet', 'New work submissions will appear here.')}
                </td>
              </tr>
            `}
          </tbody>
        </table>
      </div>
    </section>

    <div class="notice">
      Demo storage: submission details, links and file names are saved in this browser.
      Actual files are not uploaded to a shared server in this version.
    </div>`;
}


// Open a new submission or a resubmission form
function openSubmissionModal(submissionId = '') {
  if (isManager()) {
    toast('Employees submit work. Managers review submissions.');
    return;
  }

  const existing = submissionId
    ? db.submissions.find(s => s.id === submissionId && s.user === currentUserId)
    : null;

  if (submissionId && (!existing || existing.status !== 'Changes Requested')) {
    toast('This submission cannot be resubmitted.');
    return;
  }

  const availableTasks = visibleTasks().filter(t =>
    t.status !== 'Completed' || (existing && t.id === existing.task)
  );

  if (!availableTasks.length && !existing) {
    toast('You do not have an open assigned task to submit.');
    return;
  }

  const taskOptions = availableTasks.map(t => `
    <option value="${t.id}" ${existing?.task === t.id ? 'selected' : ''}>
      ${esc(t.title)}
    </option>
  `).join('');

  openModal(
    existing ? 'Resubmit work' : 'Submit completed work',

    `<form id="submissionForm" class="form-grid">

      <div class="field full">
        <label>Assigned task *</label>
        <select name="task" required ${existing ? 'disabled' : ''}>
          ${taskOptions}
        </select>
        ${existing ? `<input type="hidden" name="task" value="${esc(existing.task)}">` : ''}
      </div>

      <div class="field full">
        <label>Submission title *</label>
        <input name="title" required maxlength="120"
          value="${esc(existing?.title || '')}"
          placeholder="Example: Initial project implementation">
      </div>

      <div class="field full">
        <label>Work description / notes *</label>
        <textarea name="notes" required maxlength="2000"
          placeholder="Explain what you completed, what is included and any important details...">${esc(existing?.notes || '')}</textarea>
      </div>

      <div class="field full">
        <label>Project links</label>
        <textarea name="links" rows="3"
          placeholder="Add one link per line&#10;https://github.com/username/project&#10;https://drive.google.com/...">${esc((existing?.links || []).join('\n'))}</textarea>
      </div>

      <div class="field full">
        <label>Upload files</label>
        <input type="file" name="files" id="submissionFiles" multiple>
        <small class="muted">You can select multiple files.</small>
      </div>

      <div class="field full">
        <label>Select a project folder</label>
        <input type="file" id="submissionFolder" webkitdirectory directory multiple>
        <small class="muted">Folder selection is supported in Chrome and Edge.</small>
      </div>

      ${existing ? `
        <div class="field full">
          <div class="notice">
            Manager feedback: ${esc(existing.reviewNote || 'Please review the requested changes.')}
          </div>
          <div class="muted" style="font-size:11px">
            Your next submission will be saved as version ${existing.version + 1}.
          </div>
        </div>
      ` : ''}

      <div class="field full">
        <div class="notice">
          Selected file names will be recorded in this demo. The actual file contents
          are not uploaded or shared with another computer.
        </div>
      </div>

    </form>`,

    `<button class="btn btn-light" onclick="closeModal()">Cancel</button>
     <button class="btn btn-primary" onclick="saveSubmission('${existing?.id || ''}')">
       ${existing ? 'Resubmit work' : 'Submit work'}
     </button>`
  );
}


// Save a new submission or create a new version
function saveSubmission(submissionId = '') {
  const form = document.getElementById('submissionForm');

  if (!form.reportValidity()) return;

  const data = Object.fromEntries(new FormData(form));
  const existing = submissionId
    ? db.submissions.find(s => s.id === submissionId && s.user === currentUserId)
    : null;

  if (submissionId && (!existing || existing.status !== 'Changes Requested')) {
    toast('This submission cannot be updated.');
    return;
  }

  const links = (data.links || '')
    .split(/\r?\n/)
    .map(x => x.trim())
    .filter(Boolean);

  for (const link of links) {
    try {
      const parsed = new URL(link);
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
    } catch (e) {
      toast('Please enter valid project links beginning with https:// or http://');
      return;
    }
  }

  const fileInput = document.getElementById('submissionFiles');
  const folderInput = document.getElementById('submissionFolder');

  const selectedFiles = [
    ...Array.from(fileInput.files || []),
    ...Array.from(folderInput.files || [])
  ];

  const newFileDetails = selectedFiles.map(file => ({
    name: file.webkitRelativePath || file.name,
    size: file.size,
    type: file.type || 'Unknown'
  }));

  const oldFiles = existing?.files || [];
  const files = [...oldFiles, ...newFileDetails];

  const now = new Date().toISOString();

  if (existing) {
    existing.title = data.title.trim();
    existing.notes = data.notes.trim();
    existing.links = links;
    existing.files = files;
    existing.version += 1;
    existing.status = 'Pending Review';
    existing.reviewNote = '';
    existing.updatedAt = now;

    existing.history = existing.history || [];
    existing.history.push({
      version: existing.version,
      status: 'Pending Review',
      date: now,
      note: 'Employee resubmitted the work.'
    });

  } else {
    const item = {
      id: 'sub' + Date.now(),
      user: currentUserId,
      task: data.task,
      title: data.title.trim(),
      notes: data.notes.trim(),
      links,
      files,
      version: 1,
      status: 'Pending Review',
      reviewNote: '',
      createdAt: now,
      updatedAt: now,
      history: [{
        version: 1,
        status: 'Pending Review',
        date: now,
        note: 'Initial submission.'
      }]
    };

    db.submissions.unshift(item);
  }

  const taskId = existing ? existing.task : data.task;
  const task = db.tasks.find(t => t.id === taskId);

  if (task) {
    task.status = 'In Review';
    task.updated = todayISO();
  }

  notify(
    'u4',
    'New work submission',
    `${user().name} submitted work for review: ${data.title.trim()}.`,
    'submission'
  );

  addActivity(`${esc(user().name)} submitted work: ${esc(data.title.trim())}.`);

  save();
  closeModal();
  currentPage = 'submissions';
  render();
  toast(existing ? 'Work resubmitted successfully' : 'Work submitted successfully');
}


// View complete submission details
function viewSubmission(id) {
  const s = db.submissions.find(x =>
    x.id === id && (isManager() || x.user === currentUserId)
  );

  if (!s) {
    toast('Submission not found.');
    return;
  }

  const task = db.tasks.find(t => t.id === s.task);

  const linksHTML = (s.links || []).map(link => `
    <div style="margin:7px 0">
      <a href="${esc(link)}" target="_blank" rel="noopener noreferrer">${esc(link)}</a>
    </div>
  `).join('') || '<span class="muted">No links submitted.</span>';

  const filesHTML = (s.files || []).map(file => `
    <div style="padding:6px 0;border-bottom:1px solid var(--line)">
      <strong>${esc(file.name)}</strong>
      <div class="task-sub">${(file.size / 1024).toFixed(1)} KB · ${esc(file.type)}</div>
    </div>
  `).join('') || '<span class="muted">No files selected.</span>';

  const historyHTML = (s.history || []).map(h => `
    <div style="padding:9px 0;border-bottom:1px solid var(--line)">
      <strong>Version ${h.version}</strong> · ${esc(h.status)}
      <div class="task-sub">${new Date(h.date).toLocaleString('en-IN')}</div>
      <div style="font-size:12px;margin-top:4px">${esc(h.note || '')}</div>
    </div>
  `).join('');

  openModal(
    'Submission details',
    `<div class="field">
      <label>Submission title</label>
      <strong>${esc(s.title)}</strong>
    </div>

    <div class="field" style="margin-top:13px">
      <label>Employee</label>
      ${esc(person(s.user))}
    </div>

    <div class="field" style="margin-top:13px">
      <label>Assigned task</label>
      ${esc(task?.title || 'Task unavailable')}
    </div>

    <div class="field" style="margin-top:13px">
      <label>Description / notes</label>
      <div style="white-space:pre-wrap">${esc(s.notes)}</div>
    </div>

    <div class="field" style="margin-top:13px">
      <label>Project links</label>
      ${linksHTML}
    </div>

    <div class="field" style="margin-top:13px">
      <label>Selected files</label>
      ${filesHTML}
    </div>

    <div class="field" style="margin-top:13px">
      <label>Current status</label>
      ${badge(s.status)}
    </div>

    ${s.reviewNote ? `
      <div class="notice" style="margin-top:13px">
        Manager feedback: ${esc(s.reviewNote)}
      </div>
    ` : ''}

    <div class="field" style="margin-top:13px">
      <label>Submission history</label>
      ${historyHTML}
    </div>`,

    `<button class="btn btn-light" onclick="closeModal()">Close</button>`
  );
}


// Manager review dialog
function reviewSubmission(id, decision) {
  if (!isManager()) {
    toast('Only the manager can review submissions.');
    return;
  }

  const s = db.submissions.find(x =>
    x.id === id && x.status === 'Pending Review'
  );

  if (!s) return;

  openModal(
    decision === 'Approved' ? 'Approve submission' : 'Request changes',

    `<p>
      You are reviewing <strong>${esc(s.title)}</strong>
      submitted by <strong>${esc(person(s.user))}</strong>.
    </p>

    <div class="field" style="margin-top:14px">
      <label>${decision === 'Approved' ? 'Review comment (optional)' : 'Explain the changes required *'}</label>
      <textarea id="submissionReviewNote" maxlength="1000"
        placeholder="Write your feedback for the employee..."></textarea>
    </div>`,

    `<button class="btn btn-light" onclick="closeModal()">Cancel</button>
     <button class="btn ${decision === 'Approved' ? 'btn-primary' : 'btn-danger'}"
       onclick="confirmSubmissionReview('${id}','${decision}')">
       Confirm
     </button>`
  );
}


// Save manager decision and notify employee
function confirmSubmissionReview(id, decision) {
  if (!isManager()) return;

  const s = db.submissions.find(x =>
    x.id === id && x.status === 'Pending Review'
  );

  if (!s) return;

  const note = document.getElementById('submissionReviewNote').value.trim();

  if (decision === 'Changes Requested' && !note) {
    toast('Please explain what changes are required.');
    return;
  }

  s.status = decision;
  s.reviewNote = note;
  s.reviewedBy = currentUserId;
  s.updatedAt = new Date().toISOString();

  s.history = s.history || [];
  s.history.push({
    version: s.version,
    status: decision,
    date: s.updatedAt,
    note: note || (decision === 'Approved' ? 'Work approved.' : 'Changes requested.')
  });

  const task = db.tasks.find(t => t.id === s.task);

  if (task) {
    if (decision === 'Approved') {
      task.status = 'Completed';
      task.progress = 100;
    } else {
      task.status = 'In Progress';
    }
    task.updated = todayISO();
  }

  notify(
    s.user,
    decision === 'Approved' ? 'Work approved' : 'Changes requested',
    decision === 'Approved'
      ? `Your submission "${s.title}" has been approved.${note ? ' Manager comment: ' + note : ''}`
      : `Changes are required for "${s.title}". Manager feedback: ${note}`,
    'submission'
  );

  addActivity(
    `${esc(user().name)} ${decision === 'Approved' ? 'approved' : 'requested changes to'} ${esc(s.title)}.`
  );

  save();
  closeModal();
  render();
  toast(decision === 'Approved' ? 'Submission approved' : 'Changes requested');
}
function renderSettings(c){c.innerHTML=pageHead('Workspace settings','Manage your local demo workspace and sample data.')+`<section class="panel"><div class="panel-head"><h2>Demo workspace</h2></div><div class="panel-body"><div class="notice">This version stores changes in this browser using LocalStorage. It is intended for demonstration and does not synchronize between devices or users.</div><p><strong>Signed in as:</strong> ${esc(user().name)} (${user().role})</p><p><strong>Storage key:</strong> project_team_dashboard_v2</p><button class="btn btn-light" onclick="exportBackup()">Download JSON backup</button> <button class="btn btn-danger" onclick="resetDemo()">Reset demo data</button></div></section>`}
function go(p){currentPage=p;searchTerm='';render()}
document.getElementById('nav').addEventListener('click',e=>{const b=e.target.closest('[data-page]');if(b)go(b.dataset.page)});
document.querySelectorAll('[data-page]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.page)));
document.getElementById('roleSelect').addEventListener('change',e=>{currentUserId=e.target.value;currentPage='overview';render();toast('Demo account switched');});
document.getElementById('notificationBtn').onclick=()=>go('notifications');
function openModal(title,body,foot){document.getElementById('modalRoot').innerHTML=`<div class="modal-backdrop" onclick="if(event.target===this)closeModal()"><div class="modal"><div class="modal-head"><h2>${title}</h2><button class="icon-btn" onclick="closeModal()">×</button></div><div class="modal-body">${body}</div>${foot?`<div class="modal-foot">${foot}</div>`:''}</div></div>`}
function closeModal(){document.getElementById('modalRoot').innerHTML=''}
function openTaskModal(taskId=null){
 if(!isManager()){toast('Only managers can create, edit or assign tasks.');return}
 const t=db.tasks.find(x=>x.id===taskId), teamList=teams();
 const selectedTeam=t?.assignedTeam||db.users.find(u=>u.id===t?.assignee)?.team||teamList[0]||'';
 const selectedMode=t?.assignedTeam?'team':'individual';
 const people=db.users.filter(u=>u.role==='employee' && u.team!=='Unassigned');
 openModal(t?'Edit task':'Create and assign task',`<form id="taskForm" class="form-grid">
 <div class="field full"><label>Task title *</label><input name="title" required maxlength="90" value="${esc(t?.title||'')}" placeholder="e.g. Review release checklist"></div>
 <div class="field full"><label>Description / expected outcome</label><textarea name="description" placeholder="Describe the work, deliverables and dependencies...">${esc(t?.description||'')}</textarea></div>
 <div class="field"><label>Project</label><select name="project">${db.projects.map(p=>`<option value="${p.id}" ${t?.project===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div>
 <div class="field"><label>Assignment type *</label><select id="assignmentType" name="assignmentType" onchange="toggleAssignmentFields()"><option value="individual" ${selectedMode==='individual'?'selected':''}>Individual employee</option><option value="team" ${selectedMode==='team'?'selected':''}>Entire team</option></select></div>
 <div class="field" id="teamAssignField"><label>Select team *</label><select id="assignedTeam" name="assignedTeam">${teamList.map(x=>`<option value="${esc(x)}" ${selectedTeam===x?'selected':''}>${esc(x)}</option>`).join('')}</select></div>
 <div class="field" id="personAssignField"><label>Select employee *</label><select id="assignee" name="assignee">${people.map(u=>`<option value="${u.id}" ${t?.assignee===u.id?'selected':''}>${esc(u.name)} — ${esc(u.team)}</option>`).join('')}</select></div>
 <div class="field"><label>Priority</label><select name="priority">${['Low','Medium','High'].map(x=>`<option ${t?.priority===x?'selected':''}>${x}</option>`).join('')}</select></div>
 <div class="field"><label>Due date *</label><input type="date" name="due" required value="${t?.due||''}"></div>
 <div class="field"><label>Initial status</label><select name="status">${['To Do','In Progress','In Review','Completed','Blocked'].map(x=>`<option ${t?.status===x?'selected':''}>${x}</option>`).join('')}</select></div>
 </form><div class="notice" style="margin-top:14px">Team assignment makes the task visible to all members of that team. Individual assignment makes it visible to the selected employee.</div>`,
 `<button class="btn btn-light" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveTask('${taskId||''}')">${t?'Save changes':'Create task'}</button>`);
 toggleAssignmentFields();
}
function toggleAssignmentFields(){const mode=document.getElementById('assignmentType')?.value,tf=document.getElementById('teamAssignField'),pf=document.getElementById('personAssignField');if(!tf||!pf)return;tf.classList.toggle('hidden',mode!=='team');pf.classList.toggle('hidden',mode!=='individual');document.getElementById('assignedTeam').required=mode==='team';document.getElementById('assignee').required=mode==='individual'}
function saveTask(id){
 if(!isManager()){toast('Only managers can create or assign tasks.');return}
 const f=document.getElementById('taskForm');if(!f.reportValidity())return;
 const d=Object.fromEntries(new FormData(f)),mode=d.assignmentType;
 if(mode==='team'){d.assignedTeam=d.assignedTeam;d.assignee=''}else{d.assignedTeam=''}
 delete d.assignmentType;
 if(id){let t=db.tasks.find(x=>x.id===id);Object.assign(t,d,{updated:todayISO()});addActivity(`${esc(user().name)} updated <b>${esc(d.title)}</b> and its assignment.`)}
 else{db.tasks.unshift({id:'t'+Date.now(),...d,creator:currentUserId,created:todayISO(),updated:todayISO(),progress:d.status==='Completed'?100:0,comments:0});addActivity(`${esc(user().name)} created <b>${esc(d.title)}</b> and assigned it to ${esc(assignmentLabel(d))}.`)}
 save();closeModal();render();toast('Task saved successfully');
}
function openTaskDetail(id){const t=db.tasks.find(x=>x.id===id);if(!t)return;const isAssignee=t.assignee===currentUserId||(t.assignedTeam&&t.assignedTeam===user().team),canEdit=false,managerEdit=isManager();const statusOpts=['To Do','In Progress','In Review','Completed','Blocked'];openModal('Task details',`<div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><div>${badge(t.status)} <span class="priority-${t.priority.toLowerCase()}" style="font-size:11px;margin-left:6px">${t.priority} priority</span></div><span class="muted" style="font-size:11px">Due ${fmtDate(t.due)}</span></div><h3 style="font-size:17px;margin:13px 0 5px">${esc(t.title)}</h3><p class="muted" style="font-size:12px">${esc(t.description||'No description provided.')}</p><div class="metric-row" style="margin:15px 0"><div class="metric"><strong style="font-size:14px">${esc(assignmentLabel(t))}</strong><span>Assigned to</span></div><div class="metric"><strong style="font-size:14px">${esc(project(t.project))}</strong><span>Project</span></div><div class="metric"><strong style="font-size:14px">${t.progress}%</strong><span>Progress</span></div></div><div class="field"><label>Update status</label><select id="detailStatus" ${!(isAssignee||canEdit||managerEdit)?'disabled':''}>${statusOpts.map(s=>`<option ${t.status===s?'selected':''}>${s}</option>`).join('')}</select></div><div class="field" style="margin-top:12px"><label>Progress (%)</label><input id="detailProgress" type="number" min="0" max="100" value="${t.progress}" ${!(isAssignee||canEdit||managerEdit)?'disabled':''}></div><div class="field" style="margin-top:12px"><label>Add work update</label><textarea id="detailNote" placeholder="What changed? Any blockers or next steps?" ${!(isAssignee||canEdit||managerEdit)?'disabled':''}></textarea></div><div class="task-sub" style="margin-top:10px">Created ${fmtDate(t.created)} · Last updated ${fmtDate(t.updated)} · ${t.comments||0} comments/updates</div>`,`${managerEdit?`<button class="btn btn-light" onclick="closeModal();openTaskModal('${id}')">Edit details</button>`:''}<button class="btn btn-light" onclick="closeModal()">Close</button><button class="btn btn-primary" ${!(isAssignee||canEdit||managerEdit)?'disabled':''} onclick="saveTaskUpdate('${id}')">Save update</button>`)}
function saveTaskUpdate(id){let t=db.tasks.find(x=>x.id===id);const status=document.getElementById('detailStatus').value,progress=Math.max(0,Math.min(100,Number(document.getElementById('detailProgress').value)||0)),note=document.getElementById('detailNote').value.trim();t.status=status;t.progress=status==='Completed'?100:progress;t.updated=new Date().toISOString().slice(0,10);if(note){db.updates.unshift({id:'a'+Date.now(),user:currentUserId,task:id,text:note,date:new Date().toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})});t.comments=(t.comments||0)+1;addActivity(`${esc(user().name)} added a progress update to <b>${esc(t.title)}</b>.`)}else addActivity(`${esc(user().name)} changed <b>${esc(t.title)}</b> to ${esc(status)}.`);save();closeModal();render();toast('Work update saved')}
function openProjectModal(){if(!isManager()){toast('Only managers can create projects.');return;}openModal('Create project',`<form id="projectForm" class="form-grid"><div class="field full"><label>Project name *</label><input name="name" required></div><div class="field full"><label>Description</label><textarea name="description"></textarea></div><div class="field"><label>Project owner</label><select name="owner">${db.users.filter(u=>u.role==='manager').map(u=>`<option value="${u.id}">${esc(u.name)}</option>`).join('')}</select></div><div class="field"><label>Due date</label><input type="date" name="due" required></div></form>`,`<button class="btn btn-light" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveProject()">Create project</button>`)}
function saveProject(){const f=document.getElementById('projectForm');if(!f.reportValidity())return;let d=Object.fromEntries(new FormData(f));db.projects.push({id:'p'+Date.now(),...d,status:'Planning'});addActivity(`${esc(user().name)} created project <b>${esc(d.name)}</b>.`);save();closeModal();render();toast('Project created')}
function openUserModal(){if(!isManager())return;openModal('Add employee',`<form id="userForm" class="form-grid"><div class="field"><label>Full name *</label><input name="name" required></div><div class="field"><label>Job title *</label><input name="title" required></div><div class="field"><label>Email *</label><input type="email" name="email" required></div><div class="field"><label>Department</label><select name="team" id="newEmployeeTeam">${teams().map(x=>`<option>${esc(x)}</option>`).join('')}<option value="__new">＋ Create new team</option></select><input id="newTeamName" placeholder="Enter new team name" class="hidden" style="margin-top:7px" /></div><div class="field"><label>Role</label><select name="role"><option value="employee">Employee</option></select></div></form>`,`<button class="btn btn-light" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="saveUser()">Add employee</button>`);document.getElementById('newEmployeeTeam').addEventListener('change',e=>document.getElementById('newTeamName').classList.toggle('hidden',e.target.value!=='__new'))}
function saveUser(){if(!isManager()){toast('Only the manager can add employees.');return}const f=document.getElementById('userForm');if(!f.reportValidity())return;let d=Object.fromEntries(new FormData(f));const teamSelect=document.getElementById('newEmployeeTeam');if(teamSelect.value==='__new'){const newTeam=document.getElementById('newTeamName').value.trim();if(!newTeam){toast('Enter a name for the new team');return}d.team=newTeam}if(db.users.some(u=>u.email.toLowerCase()===d.email.toLowerCase())){toast('That email address already exists');return}db.users.push({id:'u'+Date.now(),...d});addActivity(`${esc(user().name)} added ${esc(d.name)} to the directory.`);save();closeModal();render();toast('Team member added')}
function openRemoveEmployeeModal(id){
 if(!isManager()){toast('Only the manager can remove team members.');return}
 const employee=db.users.find(u=>u.id===id);
 if(!employee||employee.role==='manager'||employee.id===currentUserId||employee.team==='Unassigned')return;
 openModal('Remove employee from team',`<p>Are you sure you want to remove <strong>${esc(employee.name)}</strong> from <strong>${esc(employee.team)}</strong>?</p><div class="notice" style="margin-top:12px">The employee record will remain in WorkSphere and their individually assigned tasks and history will be preserved. Their department will become “Unassigned”. Team-assigned tasks will remain with the original team.</div>`,
 `<button class="btn btn-light" onclick="closeModal()">Cancel</button><button class="btn btn-danger" onclick="removeEmployeeFromTeam('${employee.id}')">Remove from team</button>`);
}
function removeEmployeeFromTeam(id){
 if(!isManager()){toast('Only the manager can remove team members.');return}
 const employee=db.users.find(u=>u.id===id);
 if(!employee||employee.role==='manager'||employee.id===currentUserId||employee.team==='Unassigned')return;
 const oldTeam=employee.team;
 employee.team='Unassigned';
 
 notify(employee.id,'Team assignment changed',`You have been removed from ${oldTeam} and moved to Unassigned. Your individual tasks and history are retained.`,'team');
 addActivity(`${esc(user().name)} removed ${esc(employee.name)} from ${esc(oldTeam)}.`);
 save();closeModal();render();toast('Employee removed from team');
}

function exportCSV(){const rows=[['Task','Project','Assigned to','Priority','Status','Due date'],...visibleTasks().map(t=>[t.title,project(t.project),assignmentLabel(t),t.priority,t.status,t.due])];const csv=rows.map(r=>r.map(x=>'"'+String(x).replace(/"/g,'""')+'"').join(',')).join('\n');download('worksphere-task-report.csv',csv,'text/csv')}
function exportBackup(){download('worksphere-backup.json',JSON.stringify(db,null,2),'application/json')}
function download(name,data,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}

function notify(target,title,body,type='general'){
 const recipients=target==='all'?db.users.map(u=>u.id):Array.isArray(target)?target:[target];
 recipients.forEach(uid=>db.notifications.unshift({id:'n'+Date.now()+Math.random().toString(16).slice(2,6),user:uid,title,body,date:new Date().toISOString(),read:false,type}));db.notifications=db.notifications.slice(0,150);
}
function dateDiff(a,b){return Math.max(1,Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/86400000)+1)}
function visibleLeaves(){return role()==='manager'?db.leaves:db.leaves.filter(l=>l.user===currentUserId)}
function leaveStatus(s){return `<span class="pill ${s==='Approved'?'p-done':s==='Rejected'?'p-blocked':'p-review'}">${esc(s)}</span>`}
function renderLeave(c){
 const arr=visibleLeaves().sort((a,b)=>b.created.localeCompare(a.created));
 c.innerHTML=pageHead('Leave management','Submit leave requests and follow their approval status.',`<button class="btn btn-primary" onclick="openLeaveModal()">＋ Request leave</button>`)+
 `<div class="stats">${stat('My requests',db.leaves.filter(x=>x.user===currentUserId).length,'Submitted by you','▤')}${stat('Pending',arr.filter(x=>x.status==='Pending').length,'In your view','◷')}${stat('Approved',arr.filter(x=>x.status==='Approved').length,'Approved requests','✓')}${stat('Rejected',arr.filter(x=>x.status==='Rejected').length,'Declined requests','!')}</div><section class="panel"><div class="panel-head"><h2>${role()==='manager'?'Workspace leave requests':'My leave requests'}</h2><span class="muted" style="font-size:11px">${arr.length} records</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Employee</th><th>Leave type</th><th>Dates</th><th>Days</th><th>Reason</th><th>Status</th><th>Action</th></tr></thead><tbody>${arr.map(l=>`<tr><td>${esc(person(l.user))}</td><td>${esc(l.type)}</td><td>${fmtDate(l.from)} – ${fmtDate(l.to)}</td><td>${l.days}</td><td>${esc(l.reason)}</td><td>${leaveStatus(l.status)}</td><td>${l.user===currentUserId&&l.status==='Pending'?`<button class="action-link" onclick="cancelLeave('${l.id}')">Withdraw</button>`:l.reviewNote?`<span title="${esc(l.reviewNote)}" class="muted">${esc(l.reviewNote)}</span>`:'—'}</td></tr>`).join('')||`<tr><td colspan="7">${empty('No leave requests','Your leave requests will appear here.')}</td></tr>`}</tbody></table></div></section>`;
}
function openLeaveModal(){const min=todayISO();openModal('Request leave',`<form id="leaveForm" class="form-grid"><div class="field"><label>Leave type *</label><select name="type" required><option>Casual Leave</option><option>Sick Leave</option><option>Earned Leave</option><option>Unpaid Leave</option><option>Compensatory Off</option></select></div><div class="field"><label>Start date *</label><input type="date" name="from" min="${min}" required onchange="updateLeaveDays()"></div><div class="field"><label>End date *</label><input type="date" name="to" min="${min}" required onchange="updateLeaveDays()"></div><div class="field"><label>Number of days</label><input id="leaveDays" value="1" readonly></div><div class="field full"><label>Reason *</label><textarea name="reason" required maxlength="500" placeholder="Briefly explain the reason for your leave"></textarea></div></form><div class="notice" style="margin-top:12px">Your request will be sent to the manager for approval. This demo does not calculate public holidays or half-days.</div>`,`<button class="btn btn-light" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="submitLeave()">Submit request</button>`)}
function updateLeaveDays(){const f=document.getElementById('leaveForm');if(!f)return;const a=f.elements.from.value,b=f.elements.to.value;document.getElementById('leaveDays').value=a&&b&&b>=a?dateDiff(a,b):'—'}
function submitLeave(){const f=document.getElementById('leaveForm');if(!f.reportValidity())return;const d=Object.fromEntries(new FormData(f));if(d.to<d.from){toast('End date cannot be before start date');return}if(db.leaves.some(l=>l.user===currentUserId&&l.status!=='Rejected'&&l.status!=='Withdrawn'&&d.from<=l.to&&d.to>=l.from)){toast('You already have a leave request for these dates');return}const item={id:'l'+Date.now(),user:currentUserId,...d,days:dateDiff(d.from,d.to),status:'Pending',created:todayISO(),reviewedBy:'',reviewNote:''};db.leaves.unshift(item);notify('u4','New leave request',`${user().name} submitted a ${d.type} request for ${fmtDate(d.from)} – ${fmtDate(d.to)}.`,'approval');addActivity(`${esc(user().name)} submitted a leave request.`);save();closeModal();render();toast('Leave request submitted')}
function cancelLeave(id){const l=db.leaves.find(x=>x.id===id);if(!l||l.user!==currentUserId||l.status!=='Pending')return;if(!confirm('Withdraw this leave request?'))return;l.status='Withdrawn';save();render();toast('Request withdrawn')}
function renderAttendance(c){const date=todayISO(),records=role()==='manager'?db.attendance.filter(a=>a.date===date):db.attendance.filter(a=>a.user===currentUserId),mine=db.attendance.find(a=>a.user===currentUserId&&a.date===date);const action=role()!=='manager'?`<button class="btn btn-primary" onclick="${mine?.checkIn&&!mine?.checkOut?'checkOut()':'checkIn()'}" ${mine?.checkOut?'disabled':''}>${mine?.checkIn&&!mine?.checkOut?'Clock out':mine?.checkOut?'Day completed':'Clock in'}</button>`:'';c.innerHTML=pageHead('Attendance','Daily check-in and check-out records. Managers can review workspace attendance.',action)+`<div class="stats">${stat('Present today',db.attendance.filter(a=>a.date===date&&a.checkIn).length,'Recorded check-ins','✓')}${stat('Currently working',db.attendance.filter(a=>a.date===date&&a.checkIn&&!a.checkOut).length,'Not clocked out yet','◷')}${stat('My check-in',mine?.checkIn||'—','Today','◷')}${stat('My check-out',mine?.checkOut||'—','Today','↗')}</div><section class="panel"><div class="panel-head"><h2>${role()==='employee'?'My attendance history':'Workspace attendance today'}</h2><span class="muted" style="font-size:11px">${fmtDate(date)}</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Employee</th><th>Date</th><th>Check in</th><th>Check out</th><th>Hours</th><th>Status</th></tr></thead><tbody>${records.sort((a,b)=>b.date.localeCompare(a.date)).map(a=>{let mins=a.checkIn&&a.checkOut?Math.max(0,(+a.checkOut.slice(0,2)*60+ +a.checkOut.slice(3))-(+a.checkIn.slice(0,2)*60+ +a.checkIn.slice(3))):0;return `<tr><td>${esc(person(a.user))}</td><td>${fmtDate(a.date)}</td><td>${a.checkIn||'—'}</td><td>${a.checkOut||'—'}</td><td>${a.checkOut?(mins/60).toFixed(1)+' h':'—'}</td><td>${badge(a.status||'Present')}</td></tr>`}).join('')||`<tr><td colspan="6">${empty('No attendance records','Check-ins will appear here.')}</td></tr>`}</tbody></table></div></section><div class="notice">Attendance is stored in this browser for demo purposes. Clock times use your device's local time; managers cannot alter records in this prototype.</div>`}
function checkIn(){const d=todayISO();if(db.attendance.some(a=>a.user===currentUserId&&a.date===d)){toast('You already have an attendance record today');return}const time=new Date().toTimeString().slice(0,5);db.attendance.unshift({id:'at'+Date.now(),user:currentUserId,date:d,checkIn:time,checkOut:'',status:'Present',note:''});notify('u4','Employee checked in',`${user().name} checked in at ${time}.`,'attendance');addActivity(`${esc(user().name)} checked in at ${time}.`);save();render();toast('Checked in successfully')}
function checkOut(){const a=db.attendance.find(x=>x.user===currentUserId&&x.date===todayISO());if(!a||!a.checkIn||a.checkOut){toast('No active check-in found');return}const time=new Date().toTimeString().slice(0,5);a.checkOut=time;addActivity(`${esc(user().name)} checked out at ${time}.`);save();render();toast('Checked out successfully')}
function renderApprovals(c){if(!isManager()){c.innerHTML=pageHead('Manager approvals','This workspace area is restricted to managers.')+`<div class="notice">You can view your leave requests under Leave management. Only a Manager can approve or reject them.</div>`;return}const pending=db.leaves.filter(l=>l.status==='Pending');c.innerHTML=pageHead('Manager approvals','Review and decide on pending leave requests.')+`<div class="stats">${stat('Pending requests',pending.length,'Awaiting a decision','◷')}${stat('Approved this month',db.leaves.filter(l=>l.status==='Approved'&&l.created.slice(0,7)===todayISO().slice(0,7)).length,'Leave requests','✓')}${stat('Rejected',db.leaves.filter(l=>l.status==='Rejected').length,'All time','!')}${stat('Attendance today',db.attendance.filter(a=>a.date===todayISO()).length,'Recorded employees','▤')}</div><section class="panel"><div class="panel-head"><h2>Leave requests awaiting approval</h2><span class="muted" style="font-size:11px">${pending.length} pending</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Employee</th><th>Department</th><th>Leave</th><th>Dates</th><th>Reason</th><th>Action</th></tr></thead><tbody>${pending.map(l=>`<tr><td>${esc(person(l.user))}</td><td>${esc(db.users.find(u=>u.id===l.user)?.team||'')}</td><td>${esc(l.type)} · ${l.days} day(s)</td><td>${fmtDate(l.from)} – ${fmtDate(l.to)}</td><td>${esc(l.reason)}</td><td><button class="action-link" onclick="reviewLeave('${l.id}','Approved')">Approve</button><button class="action-link" style="color:var(--red)" onclick="reviewLeave('${l.id}','Rejected')">Reject</button></td></tr>`).join('')||`<tr><td colspan="6">${empty('Nothing to approve','New leave requests will appear here.')}</td></tr>`}</tbody></table></div></section><div class="notice">Only the Manager role can approve or reject requests. Employees can view their own requests; only the Manager can make final decisions.</div>`}
function reviewLeave(id,status){if(!isManager()){toast('Only the manager can approve leave');return}const l=db.leaves.find(x=>x.id===id&&x.status==='Pending');if(!l)return;openModal(status+' leave request',`<p>Are you sure you want to <strong>${status.toLowerCase()}</strong> ${esc(person(l.user))}'s ${esc(l.type)} request for ${fmtDate(l.from)} – ${fmtDate(l.to)}?</p><div class="field"><label>Decision note (optional)</label><textarea id="reviewNote" maxlength="300" placeholder="Add a short note for the employee"></textarea></div>`,`<button class="btn btn-light" onclick="closeModal()">Cancel</button><button class="btn ${status==='Approved'?'btn-primary':'btn-danger'}" onclick="confirmLeaveReview('${id}','${status}')">Confirm ${status.toLowerCase()}</button>`)}
function confirmLeaveReview(id,status){const l=db.leaves.find(x=>x.id===id&&x.status==='Pending');if(!l||!isManager())return;l.status=status;l.reviewedBy=currentUserId;l.reviewNote=document.getElementById('reviewNote').value.trim();notify(l.user,'Leave request '+status.toLowerCase(),`Your ${l.type} request for ${fmtDate(l.from)} – ${fmtDate(l.to)} was ${status.toLowerCase()}.${l.reviewNote?' Note: '+l.reviewNote:''}`,'leave');addActivity(`${esc(user().name)} ${status.toLowerCase()} ${esc(person(l.user))}'s leave request.`);save();closeModal();render();toast('Leave request '+status.toLowerCase())}
function renderAnnouncements(c){const list=db.announcements.filter(a=>a.audience==='All'||a.audience===user().team||a.audience===currentUserId).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.created.localeCompare(a.created));c.innerHTML=pageHead('Announcements','Company notices, team updates and important reminders.',canManage()?`<button class="btn btn-primary" onclick="openAnnouncementModal()">＋ New announcement</button>`:'')+`${list.map(a=>`<section class="panel"><div class="panel-head"><div><h2>${esc(a.title)} ${a.pinned?'<span class="pill p-progress">Pinned</span>':''}</h2><div class="task-sub">${esc(person(a.author))} · ${new Date(a.created).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</div></div><span class="pill p-todo">${a.audience==='All'?'Everyone':esc(a.audience)}</span></div><div class="panel-body" style="font-size:13px;white-space:pre-wrap">${esc(a.body)}</div></section>`).join('')||empty('No announcements','New notices will appear here.')}`}
function openAnnouncementModal(){if(!canManage())return;openModal('Publish announcement',`<form id="announcementForm" class="form-grid"><div class="field full"><label>Title *</label><input name="title" required maxlength="100"></div><div class="field full"><label>Message *</label><textarea name="body" required maxlength="1500"></textarea></div><div class="field"><label>Audience</label><select name="audience"><option>All</option>${teams().map(t=>`<option>${esc(t)}</option>`).join('')}</select></div><div class="field"><label><input type="checkbox" name="pinned" value="yes" style="width:auto"> Pin announcement</label></div></form>`,`<button class="btn btn-light" onclick="closeModal()">Cancel</button><button class="btn btn-primary" onclick="publishAnnouncement()">Publish</button>`)}
function publishAnnouncement(){const f=document.getElementById('announcementForm');if(!f.reportValidity())return;const d=Object.fromEntries(new FormData(f)),item={id:'an'+Date.now(),title:d.title,body:d.body,audience:d.audience||'All',author:currentUserId,created:new Date().toISOString(),pinned:d.pinned==='yes'};db.announcements.unshift(item);const recipients=item.audience==='All'?'all':db.users.filter(u=>u.team===item.audience).map(u=>u.id);notify(recipients,'New announcement',item.title,'announcement');addActivity(`${esc(user().name)} published an announcement: <b>${esc(item.title)}</b>.`);save();closeModal();render();toast('Announcement published')}
function renderNotifications(c){const list=db.notifications.filter(n=>n.user===currentUserId).sort((a,b)=>b.date.localeCompare(a.date)),unread=list.filter(n=>!n.read).length;c.innerHTML=pageHead('Notifications','Updates about leave requests, approvals, attendance and announcements.',`<button class="btn btn-light" onclick="markAllRead()">Mark all as read</button>`)+`<div class="stats">${stat('Total notifications',list.length,'For your account','♧')}${stat('Unread',unread,'Need your attention','◷')}${stat('Announcements',list.filter(n=>n.type==='announcement').length,'Workspace notices','▣')}${stat('Approvals',list.filter(n=>n.type==='approval'||n.type==='leave').length,'Leave updates','✓')}</div><section class="panel"><div class="panel-head"><h2>Recent notifications</h2><span class="muted" style="font-size:11px">${unread} unread</span></div><div class="panel-body">${list.map(n=>`<div style="padding:13px 4px;border-bottom:1px solid var(--line);display:flex;gap:12px;align-items:flex-start;opacity:${n.read?'.65':'1'}"><span class="activity-dot" style="background:${n.read?'#c3cad5':'#3977db'}"></span><div style="flex:1"><strong style="font-size:12px">${esc(n.title)}</strong><div style="font-size:12px;margin-top:4px">${esc(n.body)}</div><div class="task-sub">${new Date(n.date).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'})}</div></div>${!n.read?`<button class="action-link" onclick="markRead('${n.id}')">Mark read</button>`:'<span class="muted" style="font-size:10px">Read</span>'}</div>`).join('')||empty('You are all caught up','Notifications will appear here when something needs your attention.')}</div></section>`}
function markRead(id){const n=db.notifications.find(x=>x.id===id&&x.user===currentUserId);if(n)n.read=true;save();render()}
function markAllRead(){db.notifications.filter(n=>n.user===currentUserId).forEach(n=>n.read=true);save();render();toast('All notifications marked as read')}

function resetDemo(){if(!confirm('Reset all dashboard changes and restore the original sample data?'))return;db=JSON.parse(JSON.stringify(SEED));save();currentUserId='u4';currentPage='overview';render();toast('Demo data reset')}
render();
