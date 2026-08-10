const SUPABASE_URL = 'https://nkrllewujcedjpexxxdh.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5rcmxsZXd1amNlZGpwZXh4eGRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYwOTQzNDMsImV4cCI6MjEwMTY3MDM0M30.99L_zKLMKjK0xrXe0lwlf51x2snKNjSPoUO0pRzwXGQ';

const supabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

let currentGroupId = null;
let currentUserId = null;


// ===============================
// START APP
// ===============================

document.addEventListener("DOMContentLoaded", () => {

    const savedUser = localStorage.getItem("currentUserId");

    if (savedUser) {

        currentUserId = savedUser;
        showDashboard();

    } else {

        document
            .getElementById("auth-page")
            .classList.remove("hidden");

    }

});


// ===============================
// UTILITIES
// ===============================

function hideModals() {

    document
        .querySelectorAll(".modal")
        .forEach(m => m.classList.add("hidden"));

}


// ===============================
// LOGIN / REGISTER
// ===============================

async function login() {

    const first = document.getElementById("authFirst").value.trim();
    const last = document.getElementById("authLast").value.trim();
    const email = document.getElementById("authEmail").value.trim().toLowerCase();
    const dept = document.getElementById("authDept").value;

    if (!first || !email) {

        alert("Name and email required");
        return;

    }

    let { data: user, error } =
        await supabase
            .from("USERS")
            .select("*")
            .eq("email", email)
            .maybeSingle();

    if (error) {

        console.log(error);
        alert("Database error");
        return;

    }

    if (!user) {

        const { data: newUser, error: createError } =
            await supabase
                .from("USERS")
                .insert({
                    first_name: first,
                    last_name: last,
                    email: email,
                    department: dept
                })
                .select()
                .single();

        if (createError) {

            console.log(createError);
            alert("Could not create account");
            return;

        }

        user = newUser;

    }

    currentUserId = user.user_id;

    localStorage.setItem("currentUserId", currentUserId);

    showDashboard();

}


// ===============================
// LOGOUT
// ===============================

function logout() {

    localStorage.removeItem("currentUserId");
    location.reload();

}


// ===============================
// DASHBOARD
// ===============================

async function showDashboard() {

    document.getElementById("auth-page").classList.add("hidden");
    document.getElementById("dashboard").classList.remove("hidden");

    const { data: user } = await supabase
        .from("USERS")
        .select("*")
        .eq("user_id", currentUserId)
        .single();

    if (user) {

        document.getElementById("current-user-name").innerText = user.first_name;

    }

    loadGroups();

}


// ===============================
// GROUPS
// ===============================

async function loadGroups() {

    const { data, error } = await supabase
        .from("GROUP_MEMBERS")
        .select(`STUDY_GROUPS(*)`)
        .eq("user_id", currentUserId);

    if (error) {

        console.log(error);
        return;

    }

    const groups = data.map(x => x.STUDY_GROUPS);

    document.getElementById("group-list").innerHTML =

        groups.length ?

            groups.map(g => `
                <div class="card" onclick="openGroup('${g.group_id}')">
                    <h3>${g.group_name}</h3>
                    <p>${g.description || ""}</p>
                </div>
            `).join("")

            :

            "No groups created yet";

}

function showCreateGroup() {

    document.getElementById("create-group-modal").classList.remove("hidden");

}

async function createGroup() {

    const { data: group, error } = await supabase
        .from("STUDY_GROUPS")
        .insert({
            group_name: document.getElementById("groupName").value,
            description: document.getElementById("groupDesc").value,
            creator_id: currentUserId
        })
        .select()
        .single();

    if (error) {

        console.log(error);
        return;

    }

    await supabase
        .from("GROUP_MEMBERS")
        .insert({
            group_id: group.group_id,
            user_id: currentUserId,
            role: "Admin"
        });

    hideModals();
    loadGroups();

}

async function openGroup(id) {

    currentGroupId = id;

    const { data: g } = await supabase
        .from("STUDY_GROUPS")
        .select("*")
        .eq("group_id", id)
        .single();

    document.getElementById("dashboard").classList.add("hidden");
    document.getElementById("group-page").classList.remove("hidden");

    document.getElementById("group-name").innerText = g.group_name;

    loadSessions();
    loadResources();

}

function backToDashboard() {

    document.getElementById("group-page").classList.add("hidden");
    document.getElementById("dashboard").classList.remove("hidden");

    loadGroups();

}


// ===============================
// SESSIONS
// ===============================

function showCreateSession() {

    document.getElementById("create-session-modal").classList.remove("hidden");

}

async function loadSessions() {

    const { data: sessions } = await supabase
        .from("STUDY_SESSIONS")
        .select("*")
        .eq("group_id", currentGroupId);

    document.getElementById("session-list").innerHTML =

        sessions.length ?

            sessions.map(s => `
                <div class="card">
                    <b>${s.topic}</b><br>
                    ${s.session_date}<br>
                    ${s.start_time} - ${s.end_time}<br>
                    ${s.venue || ""}
                </div>
            `).join("")

            :

            "No sessions";

}

async function createSession() {

    await supabase
        .from("STUDY_SESSIONS")
        .insert({
            group_id: currentGroupId,
            topic: document.getElementById("sessionTopic").value,
            session_date: document.getElementById("sessionDate").value,
            start_time: document.getElementById("sessionStart").value,
            end_time: document.getElementById("sessionEnd").value,
            venue: document.getElementById("sessionVenue").value
        });

    hideModals();
    loadSessions();

}


// ===============================
// RESOURCES
// ===============================

async function loadResources() {

    const { data: resources } = await supabase
        .from("RESOURCES")
        .select(`*, USERS(first_name)`)
        .eq("group_id", currentGroupId);

    document.getElementById("resource-list").innerHTML =

        resources.length ?

            resources.map(r => `
                <div class="card">
                    <a href="${r.file_url}" target="_blank">${r.resource_title}</a><br>
                    Uploaded by: ${r.USERS.first_name}
                </div>
            `).join("")

            :

            "No resources";

}

async function addResource() {

    await supabase
        .from("RESOURCES")
        .insert({
            group_id: currentGroupId,
            resource_title: document.getElementById("resourceTitle").value,
            file_url: document.getElementById("resourceLink").value,
            uploaded_by: currentUserId
        });

    document.getElementById("resourceTitle").value = "";
    document.getElementById("resourceLink").value = "";

    loadResources();

}


// ===============================
// MEMBERS
// ===============================

async function showGroupMembers() {

    const { data: members } = await supabase
        .from("GROUP_MEMBERS")
        .select(`USERS(*)`)
        .eq("group_id", currentGroupId);

    document.getElementById("members-list").innerHTML = members.map(m => `
        <div class="card">
            ${m.USERS.first_name} - ${m.USERS.email}
        </div>
    `).join("");

    const { data: users } = await supabase
        .from("USERS")
        .select("*");

    document.getElementById("add-member-select").innerHTML = users.map(u => `
        <option value="${u.user_id}">${u.first_name}</option>
    `).join("");

    document.getElementById("members-modal").classList.remove("hidden");

}

async function addMemberToGroup() {

    await supabase
        .from("GROUP_MEMBERS")
        .insert({
            group_id: currentGroupId,
            user_id: document.getElementById("add-member-select").value,
            role: "Member"
        });

    showGroupMembers();

}
