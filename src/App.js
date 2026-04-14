import React, { useEffect, useMemo, useState } from "react";
import { Mail, Users, MessageSquare, Shield, UserPlus, LogIn, LogOut, Search, Plus, Settings, Ban, UserX, Crown, Send, ChevronLeft, ChevronRight } from "lucide-react";

const LS_KEY = "gmail_like_chat_app_v1";

function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveState(state) {
  localStorage.setItem(LS_KEY, JSON.stringify(state));
}

const seedState = {
  currentUserId: null,
  users: [
    {
      id: "u_demo_owner",
      username: "owner",
      email: "owner@example.com",
      password: "password",
      status: "active",
      createdAt: Date.now(),
    },
    {
      id: "u_demo_user",
      username: "alice",
      email: "alice@example.com",
      password: "password",
      status: "active",
      createdAt: Date.now(),
    },
  ],
  chats: [
    {
      id: "c_dm_demo",
      type: "dm",
      title: "owner ↔ alice",
      members: ["u_demo_owner", "u_demo_user"],
      ownerId: "u_demo_owner",
      bannedUsers: [],
      messages: [
        {
          id: uid("m"),
          senderId: "u_demo_owner",
          text: "ようこそ。ここはデモの個人チャットです。",
          createdAt: Date.now() - 1000 * 60 * 15,
        },
        {
          id: uid("m"),
          senderId: "u_demo_user",
          text: "グループチャットも使える？",
          createdAt: Date.now() - 1000 * 60 * 12,
        },
      ],
    },
    {
      id: "c_group_demo",
      type: "group",
      title: "Study Group",
      members: ["u_demo_owner", "u_demo_user"],
      ownerId: "u_demo_owner",
      bannedUsers: [],
      messages: [
        {
          id: uid("m"),
          senderId: "u_demo_owner",
          text: "これはグループチャットです。オーナーはメンバー管理ができます。",
          createdAt: Date.now() - 1000 * 60 * 9,
        },
      ],
    },
  ],
  nextIds: { user: 3, chat: 3 },
};

function timeLabel(ts) {
  const d = new Date(ts);
  return d.toLocaleString("ja-JP", { hour: "2-digit", minute: "2-digit", month: "2-digit", day: "2-digit" });
}

function avatarLabel(name) {
  return (name || "?").slice(0, 1).toUpperCase();
}

function App() {
  const [state, setState] = useState(() => loadState() || seedState);
  const [mode, setMode] = useState("login");
  const [authForm, setAuthForm] = useState({ username: "", email: "", password: "" });
  const [authError, setAuthError] = useState("");
  const [query, setQuery] = useState("");
  const [selectedChatId, setSelectedChatId] = useState(null);
  const [messageText, setMessageText] = useState("");
  const [newGroupName, setNewGroupName] = useState("");
  const [newGroupMemberEmail, setNewGroupMemberEmail] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const currentUser = state.users.find((u) => u.id === state.currentUserId) || null;

  const visibleChats = useMemo(() => {
    if (!currentUser) return [];
    return state.chats.filter((chat) => {
      const memberOk = chat.members.includes(currentUser.id);
      const notBanned = !chat.bannedUsers?.includes(currentUser.id);
      const searchOk = !query.trim() || chat.title.toLowerCase().includes(query.toLowerCase());
      return memberOk && notBanned && searchOk;
    });
  }, [state.chats, currentUser, query]);

  useEffect(() => {
    if (!selectedChatId && visibleChats.length > 0) {
      setSelectedChatId(visibleChats[0].id);
    }
    if (selectedChatId && !visibleChats.some((c) => c.id === selectedChatId)) {
      setSelectedChatId(visibleChats[0]?.id || null);
    }
  }, [visibleChats, selectedChatId]);

  const selectedChat = useMemo(
    () => state.chats.find((c) => c.id === selectedChatId) || null,
    [state.chats, selectedChatId]
  );

  const selectedChatMembers = useMemo(() => {
    if (!selectedChat) return [];
    return selectedChat.members
      .map((id) => state.users.find((u) => u.id === id))
      .filter(Boolean);
  }, [selectedChat, state.users]);

  function register() {
    setAuthError("");
    const email = authForm.email.trim().toLowerCase();
    const username = authForm.username.trim();
    const password = authForm.password;

    if (!email || !username || !password) {
      setAuthError("メールアドレス、ユーザー名、パスワードを入力してください。");
      return;
    }
    if (state.users.some((u) => u.email.toLowerCase() === email)) {
      setAuthError("そのメールアドレスはすでに使われています。");
      return;
    }
    if (state.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      setAuthError("そのユーザー名はすでに使われています。");
      return;
    }

    const user = {
      id: `u_${state.nextIds.user}`,
      username,
      email,
      password,
      status: "active",
      createdAt: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      users: [...prev.users, user],
      currentUserId: user.id,
      nextIds: { ...prev.nextIds, user: prev.nextIds.user + 1 },
    }));
    setAuthForm({ username: "", email: "", password: "" });
  }

  function login() {
    setAuthError("");
    const email = authForm.email.trim().toLowerCase();
    const password = authForm.password;
    const user = state.users.find((u) => u.email.toLowerCase() === email && u.password === password);
    if (!user) {
      setAuthError("メールアドレスかパスワードが違います。");
      return;
    }
    if (user.status === "banned") {
      setAuthError("このアカウントは利用停止されています。");
      return;
    }
    setState((prev) => ({ ...prev, currentUserId: user.id }));
    setAuthForm({ username: "", email: "", password: "" });
  }

  function logout() {
    setState((prev) => ({ ...prev, currentUserId: null }));
  }

  function sendMessage() {
    if (!currentUser || !selectedChat || !messageText.trim()) return;
    const chat = selectedChat;
    const isMember = chat.members.includes(currentUser.id);
    const isBanned = chat.bannedUsers?.includes(currentUser.id);
    if (!isMember || isBanned) return;

    const newMessage = {
      id: uid("m"),
      senderId: currentUser.id,
      text: messageText.trim(),
      createdAt: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === chat.id ? { ...c, messages: [...c.messages, newMessage] } : c
      ),
    }));
    setMessageText("");
  }

  function createGroup() {
    if (!currentUser) return;
    const title = newGroupName.trim();
    if (!title) return;

    const memberIds = [currentUser.id];
    const extra = state.users.find((u) => u.email.toLowerCase() === newGroupMemberEmail.trim().toLowerCase());
    if (extra && extra.id !== currentUser.id) memberIds.push(extra.id);

    const chat = {
      id: `c_${state.nextIds.chat}`,
      type: "group",
      title,
      members: memberIds,
      ownerId: currentUser.id,
      bannedUsers: [],
      messages: [
        {
          id: uid("m"),
          senderId: currentUser.id,
          text: `グループ「${title}」を作成しました。`,
          createdAt: Date.now(),
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      chats: [...prev.chats, chat],
      nextIds: { ...prev.nextIds, chat: prev.nextIds.chat + 1 },
    }));
    setNewGroupName("");
    setNewGroupMemberEmail("");
    setSelectedChatId(chat.id);
  }

  function addMemberToGroup() {
    if (!currentUser || !selectedChat || selectedChat.type !== "group") return;
    if (selectedChat.ownerId !== currentUser.id) return;
    const email = newGroupMemberEmail.trim().toLowerCase();
    const target = state.users.find((u) => u.email.toLowerCase() === email);
    if (!target) return alert("そのメールアドレスのユーザーが見つかりません。");
    if (selectedChat.members.includes(target.id)) return;
    if (selectedChat.bannedUsers?.includes(target.id)) return;

    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === selectedChat.id
          ? {
              ...c,
              members: [...c.members, target.id],
              messages: [
                ...c.messages,
                {
                  id: uid("m"),
                  senderId: currentUser.id,
                  text: `${target.username} をメンバーに追加しました。`,
                  createdAt: Date.now(),
                },
              ],
            }
          : c
      ),
    }));
    setNewGroupMemberEmail("");
  }

  function kickMember(userId) {
    if (!currentUser || !selectedChat || selectedChat.type !== "group") return;
    if (selectedChat.ownerId !== currentUser.id || userId === currentUser.id) return;
    const kicked = state.users.find((u) => u.id === userId);
    if (!kicked) return;

    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === selectedChat.id
          ? {
              ...c,
              members: c.members.filter((id) => id !== userId),
              messages: [
                ...c.messages,
                {
                  id: uid("m"),
                  senderId: currentUser.id,
                  text: `${kicked.username} を追放しました。`,
                  createdAt: Date.now(),
                },
              ],
            }
          : c
      ),
    }));
  }

  function banMember(userId) {
    if (!currentUser || !selectedChat || selectedChat.type !== "group") return;
    if (selectedChat.ownerId !== currentUser.id || userId === currentUser.id) return;
    const banned = state.users.find((u) => u.id === userId);
    if (!banned) return;

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, status: u.status === "banned" ? "banned" : u.status } : u)),
      chats: prev.chats.map((c) =>
        c.id === selectedChat.id
          ? {
              ...c,
              members: c.members.filter((id) => id !== userId),
              bannedUsers: Array.from(new Set([...(c.bannedUsers || []), userId])),
              messages: [
                ...c.messages,
                {
                  id: uid("m"),
                  senderId: currentUser.id,
                  text: `${banned.username} を出禁にしました。`,
                  createdAt: Date.now(),
                },
              ],
            }
          : c
      ),
    }));
  }

  function startDirectChat(targetUser) {
    if (!currentUser || !targetUser) return;
    const exists = state.chats.find(
      (c) => c.type === "dm" && c.members.length === 2 && c.members.includes(currentUser.id) && c.members.includes(targetUser.id)
    );
    if (exists) {
      setSelectedChatId(exists.id);
      return;
    }
    const chat = {
      id: `c_${state.nextIds.chat}`,
      type: "dm",
      title: `${currentUser.username} ↔ ${targetUser.username}`,
      members: [currentUser.id, targetUser.id],
      ownerId: currentUser.id,
      bannedUsers: [],
      messages: [
        {
          id: uid("m"),
          senderId: currentUser.id,
          text: "DMを開始しました。",
          createdAt: Date.now(),
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      chats: [...prev.chats, chat],
      nextIds: { ...prev.nextIds, chat: prev.nextIds.chat + 1 },
    }));
    setSelectedChatId(chat.id);
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-4xl grid md:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-slate-900/80 border border-slate-800 p-8 shadow-2xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-12 w-12 rounded-2xl bg-indigo-500/20 flex items-center justify-center border border-indigo-400/30">
                <Mail className="h-6 w-6 text-indigo-300" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">MailChat</h1>
                <p className="text-sm text-slate-400">メール風のチャットサイト</p>
              </div>
            </div>
            <h2 className="text-3xl font-semibold mb-3">個人チャットもグループ管理もできる</h2>
            <p className="text-slate-300 leading-relaxed">
              メールアドレス・ユーザー名・パスワードで登録して、DMとグループチャットを使えるデモです。
              グループのオーナーはメンバー追加、追放、出禁にできます。
            </p>
            <div className="mt-8 grid grid-cols-2 gap-3 text-sm text-slate-300">
              <div className="rounded-2xl bg-slate-800/70 p-4 border border-slate-700">登録・ログイン</div>
              <div className="rounded-2xl bg-slate-800/70 p-4 border border-slate-700">個人チャット</div>
              <div className="rounded-2xl bg-slate-800/70 p-4 border border-slate-700">グループ作成</div>
              <div className="rounded-2xl bg-slate-800/70 p-4 border border-slate-700">オーナー権限</div>
            </div>
          </div>

          <div className="rounded-3xl bg-white text-slate-900 p-8 shadow-2xl">
            <div className="flex gap-2 mb-6">
              <button
                onClick={() => setMode("login")}
                className={`px-4 py-2 rounded-xl font-medium ${mode === "login" ? "bg-slate-900 text-white" : "bg-slate-100"}`}
              >
                ログイン
              </button>
              <button
                onClick={() => setMode("register")}
                className={`px-4 py-2 rounded-xl font-medium ${mode === "register" ? "bg-slate-900 text-white" : "bg-slate-100"}`}
              >
                新規登録
              </button>
            </div>

            <div className="space-y-4">
              {mode === "register" && (
                <div>
                  <label className="text-sm font-medium">ユーザー名</label>
                  <input
                    className="mt-1 w-full rounded-xl border p-3 outline-none focus:ring-2 focus:ring-slate-900"
                    value={authForm.username}
                    onChange={(e) => setAuthForm((f) => ({ ...f, username: e.target.value }))}
                    placeholder="taro"
                  />
                </div>
              )}
              <div>
                <label className="text-sm font-medium">メールアドレス</label>
                <input
                  className="mt-1 w-full rounded-xl border p-3 outline-none focus:ring-2 focus:ring-slate-900"
                  value={authForm.email}
                  onChange={(e) => setAuthForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="taro@example.com"
                />
              </div>
              <div>
                <label className="text-sm font-medium">パスワード</label>
                <input
                  type="password"
                  className="mt-1 w-full rounded-xl border p-3 outline-none focus:ring-2 focus:ring-slate-900"
                  value={authForm.password}
                  onChange={(e) => setAuthForm((f) => ({ ...f, password: e.target.value }))}
                  placeholder="password"
                />
              </div>
              {authError && <p className="text-sm text-red-600">{authError}</p>}
              <button
                onClick={mode === "login" ? login : register}
                className="w-full rounded-xl bg-slate-900 text-white py-3 font-medium flex items-center justify-center gap-2"
              >
                {mode === "login" ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                {mode === "login" ? "ログイン" : "登録して始める"}
              </button>
            </div>

            <div className="mt-6 text-xs text-slate-500 leading-relaxed">
              デモアカウント: owner@example.com / password, alice@example.com / password
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      <aside className={`${sidebarOpen ? "w-80" : "w-16"} transition-all duration-300 border-r border-slate-800 bg-slate-900/80 backdrop-blur flex flex-col`}>
        <div className="p-4 flex items-center justify-between border-b border-slate-800">
          {sidebarOpen && (
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-indigo-500/20 flex items-center justify-center border border-indigo-400/30">
                <Mail className="h-5 w-5 text-indigo-300" />
              </div>
              <div>
                <div className="font-semibold">MailChat</div>
                <div className="text-xs text-slate-400">{currentUser.username}</div>
              </div>
            </div>
          )}
          <button onClick={() => setSidebarOpen((v) => !v)} className="p-2 rounded-xl hover:bg-slate-800">
            {sidebarOpen ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
          </button>
        </div>

        <div className="p-4 space-y-3 border-b border-slate-800">
          <div className="relative">
            <Search className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="チャット検索"
              className="w-full rounded-2xl bg-slate-950 border border-slate-800 pl-9 pr-3 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          {sidebarOpen && (
            <div className="space-y-2">
              <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3">
                <div className="text-xs text-slate-400">クイック作成</div>
                <input
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="新しいグループ名"
                  className="mt-2 w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 outline-none"
                />
                <input
                  value={newGroupMemberEmail}
                  onChange={(e) => setNewGroupMemberEmail(e.target.value)}
                  placeholder="追加したいメールアドレス"
                  className="mt-2 w-full rounded-xl bg-slate-900 border border-slate-800 px-3 py-2 outline-none"
                />
                <button onClick={createGroup} className="mt-2 w-full rounded-xl bg-indigo-600 py-2 font-medium flex items-center justify-center gap-2">
                  <Plus className="h-4 w-4" /> グループ作成
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {visibleChats.map((chat) => {
            const active = chat.id === selectedChatId;
            return (
              <button
                key={chat.id}
                onClick={() => setSelectedChatId(chat.id)}
                className={`w-full text-left rounded-2xl p-3 border transition ${active ? "bg-indigo-600/20 border-indigo-500" : "bg-slate-950 border-slate-800 hover:bg-slate-800/70"}`}
              >
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-2xl bg-slate-800 flex items-center justify-center">
                    {chat.type === "group" ? <Users className="h-5 w-5" /> : <MessageSquare className="h-5 w-5" />}
                  </div>
                  {sidebarOpen && (
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">{chat.title}</div>
                      <div className="text-xs text-slate-400 truncate">
                        {chat.type === "group" ? "グループ" : "個人"} · {chat.messages.length}件
                      </div>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-800 space-y-3">
          {sidebarOpen && (
            <div className="rounded-2xl bg-slate-950 border border-slate-800 p-3">
              <div className="text-sm font-medium">ログイン中</div>
              <div className="text-xs text-slate-400 mt-1">{currentUser.email}</div>
            </div>
          )}
          <button onClick={logout} className="w-full rounded-2xl bg-slate-100 text-slate-900 py-3 font-medium flex items-center justify-center gap-2">
            <LogOut className="h-4 w-4" /> {sidebarOpen && "ログアウト"}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col">
        <header className="h-16 border-b border-slate-800 px-6 flex items-center justify-between bg-slate-950/60 backdrop-blur">
          <div>
            <h1 className="text-lg font-semibold">{selectedChat ? selectedChat.title : "チャットを選択"}</h1>
            <p className="text-xs text-slate-400">
              {selectedChat ? `${selectedChat.type === "group" ? "グループ" : "個人"}チャット` : "左から会話を選んでください"}
            </p>
          </div>
          {selectedChat?.type === "group" && (
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Shield className="h-4 w-4" /> オーナー: {state.users.find((u) => u.id === selectedChat.ownerId)?.username}
            </div>
          )}
        </header>

        <div className="flex-1 grid lg:grid-cols-[1fr_320px] gap-0 min-h-0">
          <section className="flex flex-col min-h-0 border-r border-slate-800">
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-950">
              {!selectedChat ? (
                <div className="h-full flex items-center justify-center text-slate-500">会話を選択してください。</div>
              ) : (
                selectedChat.messages.map((msg) => {
                  const sender = state.users.find((u) => u.id === msg.senderId);
                  const mine = msg.senderId === currentUser.id;
                  return (
                    <div key={msg.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[78%] rounded-3xl px-4 py-3 border ${mine ? "bg-indigo-600/20 border-indigo-500/30" : "bg-slate-900 border-slate-800"}`}>
                        <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                          <span className="font-medium text-slate-200">{sender?.username || "unknown"}</span>
                          <span>·</span>
                          <span>{timeLabel(msg.createdAt)}</span>
                        </div>
                        <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-4 border-t border-slate-800 bg-slate-950">
              <div className="flex gap-3 items-end">
                <textarea
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder={selectedChat ? "メッセージを入力" : "チャットを選択"}
                  className="flex-1 min-h-[56px] max-h-40 rounded-2xl bg-slate-900 border border-slate-800 p-4 outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  disabled={!selectedChat}
                />
                <button
                  onClick={sendMessage}
                  disabled={!selectedChat || !messageText.trim()}
                  className="rounded-2xl bg-indigo-600 px-5 py-4 font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  <Send className="h-4 w-4" /> 送信
                </button>
              </div>
            </div>
          </section>

          <aside className="bg-slate-950 p-5 overflow-y-auto">
            {selectedChat ? (
              <div className="space-y-5">
                <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    {selectedChat.type === "group" ? <Users className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
                    <h2 className="font-semibold">チャット情報</h2>
                  </div>
                  <p className="text-sm text-slate-400">メンバー: {selectedChat.members.length}</p>
                  <p className="text-sm text-slate-400">種類: {selectedChat.type === "group" ? "グループ" : "個人"}</p>
                </div>

                {selectedChat.type === "group" && (
                  <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4 space-y-4">
                    <div className="flex items-center gap-2">
                      <Crown className="h-4 w-4 text-yellow-400" />
                      <h2 className="font-semibold">メンバー管理</h2>
                    </div>

                    <div className="flex gap-2">
                      <input
                        value={newGroupMemberEmail}
                        onChange={(e) => setNewGroupMemberEmail(e.target.value)}
                        placeholder="追加するメールアドレス"
                        className="flex-1 rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 outline-none"
                      />
                      <button onClick={addMemberToGroup} className="rounded-xl bg-slate-100 text-slate-900 px-3 py-2 font-medium">
                        追加
                      </button>
                    </div>

                    <div className="space-y-2">
                      {selectedChatMembers.map((member) => {
                        const isOwner = member.id === selectedChat.ownerId;
                        const isMe = member.id === currentUser.id;
                        return (
                          <div key={member.id} className="rounded-2xl border border-slate-800 bg-slate-950 p-3 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="font-medium truncate">
                                {member.username} {isOwner && <span className="text-yellow-400">(owner)</span>}
                              </div>
                              <div className="text-xs text-slate-400 truncate">{member.email}</div>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => startDirectChat(member)}
                                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700"
                                title="DMを開始"
                              >
                                <MessageSquare className="h-4 w-4" />
                              </button>
                              {selectedChat.ownerId === currentUser.id && !isOwner && !isMe && (
                                <>
                                  <button
                                    onClick={() => kickMember(member.id)}
                                    className="p-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30"
                                    title="追放"
                                  >
                                    <UserX className="h-4 w-4" />
                                  </button>
                                  <button
                                    onClick={() => banMember(member.id)}
                                    className="p-2 rounded-xl bg-red-500/20 hover:bg-red-500/30"
                                    title="出禁"
                                  >
                                    <Ban className="h-4 w-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {selectedChat.ownerId !== currentUser.id && (
                      <p className="text-xs text-slate-500">管理操作はオーナーのみ可能です。</p>
                    )}
                  </div>
                )}

                <div className="rounded-3xl border border-slate-800 bg-slate-900 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Settings className="h-4 w-4" />
                    <h2 className="font-semibold">参加者</h2>
                  </div>
                  <div className="space-y-2">
                    {selectedChatMembers.map((member) => (
                      <div key={member.id} className="flex items-center gap-3 rounded-2xl bg-slate-950 border border-slate-800 p-3">
                        <div className="h-10 w-10 rounded-2xl bg-slate-800 flex items-center justify-center font-semibold">
                          {avatarLabel(member.username)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium truncate">{member.username}</div>
                          <div className="text-xs text-slate-400 truncate">{member.email}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-slate-500">情報はありません。</div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}

export default App;
