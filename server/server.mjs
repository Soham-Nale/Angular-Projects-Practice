// Local educational API. No external dependencies. Demo credentials only.
import http from "node:http";
import { randomUUID } from "node:crypto";

const PORT = Number(process.env.PORT || 3000);
const ACCESS_MS = 2 * 60 * 1000;
const REFRESH_MS = 10 * 60 * 1000;
const departments = ["Engineering", "HR", "Finance", "Marketing"];
const users = [
  {
    id: 1,
    name: "Admin",
    email: "admin@example.com",
    password: "admin123",
    role: "admin",
  },
  {
    id: 2,
    name: "Employee",
    email: "employee@example.com",
    password: "employee123",
    role: "employee",
  },
];
let employees = [
  {
    id: 1,
    name: "Rahul Sharma",
    email: "rahul@example.com",
    department: "Engineering",
    salary: 50000,
    isActive: true,
    skills: ["Angular", "JavaScript"],
  },
  {
    id: 2,
    name: "Priya Patil",
    email: "priya@example.com",
    department: "HR",
    salary: 45000,
    isActive: true,
    skills: ["Communication"],
  },
  ...Array.from({ length: 48 }, (_, i) => ({
    id: i + 3,
    name:
      ["Aarav", "Isha", "Rohan", "Meera", "Kiran", "Neha", "Amit", "Priya"][
        i % 8
      ] +
      " " +
      ["Shah", "Patil", "Joshi", "Rao", "More", "Nair"][Math.floor(i / 8)],
    email: "employee" + (i + 3) + "@example.com",
    department: departments[i % 4],
    salary: 30000 + i * 500,
    isActive: i % 5 !== 0,
    skills: ["TypeScript"],
  })),
];
let nextId = 51;
const accessTokens = new Map();
const refreshTokens = new Map();
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function send(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(status === 204 ? undefined : JSON.stringify(data));
}
async function readBody(req) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 100_000)
      throw Object.assign(new Error("Body too large"), { status: 413 });
  }
  try {
    return JSON.parse(body || "{}");
  } catch {
    throw Object.assign(new Error("Invalid JSON"), { status: 400 });
  }
}
function issueAccess(session) {
  const accessToken = randomUUID();
  session.accessToken = accessToken;
  session.accessTokenExpiresAt = Date.now() + ACCESS_MS;
  accessTokens.set(accessToken, session);
}
function publicSession(s) {
  return {
    user: s.user,
    accessToken: s.accessToken,
    refreshToken: s.refreshToken,
    accessTokenExpiresAt: s.accessTokenExpiresAt,
    refreshTokenExpiresAt: s.refreshTokenExpiresAt,
  };
}
function revoke(s) {
  if (!s) return;
  refreshTokens.delete(s.refreshToken);
  accessTokens.delete(s.accessToken);
}
function bearer(req) {
  return /^Bearer (.+)$/.exec(req.headers.authorization || "")?.[1];
}
function authenticate(req) {
  const s = accessTokens.get(bearer(req));
  if (
    !s ||
    s.accessTokenExpiresAt <= Date.now() ||
    s.refreshTokenExpiresAt <= Date.now()
  )
    return null;
  return s;
}
function validate(input) {
  return (
    input &&
    typeof input.name === "string" &&
    input.name.trim().length >= 3 &&
    !/\d/.test(input.name) &&
    typeof input.email === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email) &&
    departments.includes(input.department) &&
    typeof input.salary === "number" &&
    Number.isFinite(input.salary) &&
    input.salary >= 10000 &&
    typeof input.isActive === "boolean" &&
    Array.isArray(input.skills) &&
    input.skills.every((s) => typeof s === "string" && s.trim()) &&
    (input.attributes === undefined ||
      (input.attributes &&
        !Array.isArray(input.attributes) &&
        typeof input.attributes === "object" &&
        Object.values(input.attributes).every((v) => typeof v === "string")))
  );
}
function clean(input) {
  const { name, email, department, salary, isActive, skills, attributes } =
    input;
  return {
    name: name.trim(),
    email: email.trim(),
    department,
    salary,
    isActive,
    skills,
    ...(attributes ? { attributes } : {}),
  };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const path = url.pathname;
    const method = req.method;
    console.log(method, path);

    if (method === "POST" && path === "/api/auth/login") {
      const { email, password } = await readBody(req);
      const user = users.find(
        (u) => u.email === email && u.password === password,
      );
      if (!user) return send(res, 401, { message: "Invalid credentials" });
      const { password: _password, ...publicUser } = user;
      const s = {
        user: publicUser,
        refreshToken: randomUUID(),
        refreshTokenExpiresAt: Date.now() + REFRESH_MS,
      };
      issueAccess(s);
      refreshTokens.set(s.refreshToken, s);
      return send(res, 200, publicSession(s));
    }
    if (method === "POST" && path === "/api/auth/refresh") {
      const { refreshToken } = await readBody(req);
      await delay(500); // visible in Network tab
      const s = refreshTokens.get(refreshToken);
      if (!s || s.refreshTokenExpiresAt <= Date.now()) {
        revoke(s);
        return send(res, 401, { message: "Refresh expired or invalid" });
      }
      accessTokens.delete(s.accessToken);
      issueAccess(s);
      return send(res, 200, publicSession(s));
    }
    if (method === "POST" && path === "/api/auth/logout") {
      const { refreshToken } = await readBody(req);
      revoke(refreshTokens.get(refreshToken));
      return send(res, 204);
    }

    await delay(100); // small latency for observing parallel requests
    const session = authenticate(req);
    if (!session)
      return send(res, 401, { message: "Missing or expired access token" });

    // Demo-only button to immediately reproduce concurrent 401 responses.
    if (method === "POST" && path === "/api/demo/expire-access") {
      session.accessTokenExpiresAt = Date.now() - 1;
      return send(res, 200, { expired: true });
    }

    const match = /^\/api\/employees(?:\/(\d+))?$/.exec(path);
    if (!match) return send(res, 404, { message: "Not found" });
    const id = match[1] === undefined ? null : Number(match[1]);
    if (method === "GET") {
      if (id !== null) {
        const employee = employees.find((e) => e.id === id);
        return employee
          ? send(res, 200, employee)
          : send(res, 404, { message: "Employee not found" });
      }
      const department = url.searchParams.get("department");
      return send(
        res,
        200,
        department
          ? employees.filter((e) => e.department === department)
          : employees,
      );
    }

    // The backend independently enforces admin-only writes.
    if (session.user.role !== "admin")
      return send(res, 403, { message: "Admin permission required" });

    if (method === "POST" && id === null) {
      const input = await readBody(req);
      if (!validate(input))
        return send(res, 400, { message: "Invalid employee input" });
      const employee = { ...clean(input), id: nextId++ };
      employees.push(employee);
      return send(res, 201, employee);
    }
    if (id !== null) {
      const index = employees.findIndex((e) => e.id === id);
      if (index < 0) return send(res, 404, { message: "Employee not found" });
      if (method === "PUT" || method === "PATCH") {
        const input = await readBody(req);
        const candidate =
          method === "PATCH" ? { ...employees[index], ...input } : input;
        if (!validate(candidate))
          return send(res, 400, { message: "Invalid employee input" });
        employees[index] = { ...clean(candidate), id };
        return send(res, 200, employees[index]);
      }
      if (method === "DELETE") {
        employees.splice(index, 1);
        return send(res, 204);
      }
    }
    return send(res, 405, { message: "Method not allowed" });
  } catch (error) {
    console.error(error.message);
    if (!res.headersSent)
      send(res, error.status || 500, {
        message: error.status ? error.message : "Server error",
      });
  }
});

server.listen(PORT, "127.0.0.1", () =>
  console.log("Demo API running on http://127.0.0.1:" + PORT),
);
