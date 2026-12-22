import assert from 'node:assert/strict';
const base = 'http://127.0.0.1:' + (process.env.PORT || 3000) + '/api';
async function request(path, method = 'GET', body, token) {
  const response = await fetch(base + path, {
    method, headers: { ...(body !== undefined ? {'Content-Type':'application/json'} : {}), ...(token ? {Authorization:'Bearer '+token} : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  return { status: response.status, data: response.status === 204 ? null : await response.json() };
}
const login = await request('/auth/login', 'POST', { email:'admin@example.com', password:'admin123' });
assert.equal(login.status, 200);
let session = login.data;
let token = session.accessToken;
assert.equal((await request('/employees')).status, 401);
assert.equal((await request('/employees', 'GET', undefined, token)).status, 200);
assert.equal((await request('/employees?department=HR', 'GET', undefined, token)).data.every(e => e.department === 'HR'), true);
const input = { name:'Test Employee', email:'test@example.com', department:'HR', salary:20000, isActive:true, skills:['RxJS'] };
const created = await request('/employees','POST',input,token);
assert.equal(created.status,201);
const path = '/employees/'+created.data.id;
assert.equal((await request(path,'GET',undefined,token)).status,200);
assert.equal((await request(path,'PUT',{...input,salary:30000},token)).data.salary,30000);
assert.equal((await request(path,'PATCH',{isActive:false},token)).data.isActive,false);
const employee = await request('/auth/login','POST',{email:'employee@example.com',password:'employee123'});
assert.equal((await request(path,'DELETE',undefined,employee.data.accessToken)).status,403);
assert.equal((await request('/demo/expire-access','POST',{},token)).status,200);
const expired = await Promise.all(Array.from({length:5},()=>request('/employees','GET',undefined,token)));
assert.ok(expired.every(r=>r.status===401));
const refreshed = await request('/auth/refresh','POST',{refreshToken:session.refreshToken});
assert.equal(refreshed.status,200);
assert.notEqual(refreshed.data.accessToken,token);
token=refreshed.data.accessToken;
const retried = await Promise.all(Array.from({length:5},()=>request('/employees','GET',undefined,token)));
assert.ok(retried.every(r=>r.status===200));
assert.equal((await request(path,'DELETE',undefined,token)).status,204);
assert.equal((await request('/auth/logout','POST',{refreshToken:session.refreshToken})).status,204);
assert.equal((await request('/auth/refresh','POST',{refreshToken:session.refreshToken})).status,401);
console.log('API smoke test passed: CRUD, permissions, expiry, refresh, logout.');
