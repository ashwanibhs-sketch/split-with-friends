// Accounts, saving and loading, all through Supabase.
var Store = (function () {
  // Both values are meant to be public: see CLAUDE.md. Never put a secret key here.
  var URL_BASE = 'https://wolqxjxuclyvnbnytldw.supabase.co';
  var PUBLIC_KEY = 'sb_publishable_2kTrdDtF5_-_AdyH_8hFlw_-r2HQzra';
  var SESSION = 'split-with-friends-session';
  var CODE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var OFFLINE = 'Could not reach the server. Check your internet and try again.';
  var refreshing = null;

  var ACCOUNT_MESSAGES = {
    invalid_credentials: 'That email and password don’t match.',
    user_already_exists: 'There is already an account with this email. Log in instead.',
    email_exists: 'There is already an account with this email. Log in instead.',
    email_not_confirmed: 'This email is not confirmed yet. Check your inbox.',
    weak_password: 'Choose a longer password, at least 8 characters.',
    email_address_invalid: 'That email address doesn’t look right.',
    over_request_rate_limit: 'Too many tries. Wait a minute and try again.',
    over_email_send_rate_limit: 'Too many sign-ups right now. Try again later.'
  };

  async function call(path, body, token, method) {
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 15000);
    var headers = { apikey: PUBLIC_KEY, 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    try {
      var response = await fetch(URL_BASE + path, {
        method: method || 'POST',
        headers: headers,
        body: body ? JSON.stringify(body) : undefined,
        signal: stop.signal
      });
      var text = await response.text();
      return { ok: response.ok, status: response.status, body: text ? JSON.parse(text) : null };
    } catch (problem) {
      throw new Error(OFFLINE);
    } finally {
      clearTimeout(timer);
    }
  }

  function session() {
    try { return JSON.parse(localStorage.getItem(SESSION)); } catch (e) { return null; }
  }
  function keep(data) {
    localStorage.setItem(SESSION, JSON.stringify({
      access: data.access_token,
      refresh: data.refresh_token,
      until: Date.now() + data.expires_in * 1000
    }));
  }
  function forget() { localStorage.removeItem(SESSION); }

  function loggedOut() {
    forget();
    var error = new Error('Please log in again.');
    error.loggedOut = true;
    return error;
  }

  // The pass that proves who you are. It is renewed shortly before it runs out.
  async function token() {
    var now = session();
    if (!now) throw loggedOut();
    if (now.until - 60000 > Date.now()) return now.access;
    if (!refreshing) {
      refreshing = call('/auth/v1/token?grant_type=refresh_token', { refresh_token: now.refresh })
        .then(function (r) {
          if (!r.ok) throw r.status < 500 ? loggedOut() : new Error(OFFLINE);
          keep(r.body);
          return r.body.access_token;
        })
        .finally(function () { refreshing = null; });
    }
    return refreshing;
  }

  // Makes one of the fixed requests the database allows a logged-in person.
  async function ask(request, values) {
    var r = await call('/rest/v1/rpc/' + request, values || {}, await token());
    if (r.ok) return r.body;
    if (r.status === 401) throw loggedOut();
    // P0001 marks a message written for people to read.
    throw new Error(r.body && r.body.code === 'P0001' ? r.body.message : 'Something went wrong. Please try again.');
  }

  async function account(path, body) {
    var r = await call(path, body);
    if (!r.ok) {
      var code = r.body && (r.body.error_code || r.body.code);
      throw new Error(ACCOUNT_MESSAGES[code] || 'That didn’t work. Check your details and try again.');
    }
    if (!r.body.access_token) throw new Error('Account created. Confirm your email, then log in.');
    keep(r.body);
  }

  return {
    signedIn: function () { return !!session(); },
    signUp: function (person) {
      return account('/auth/v1/signup', {
        email: person.email,
        password: person.password,
        data: { name: person.name, age: person.age, phone: person.phone }
      });
    },
    logIn: function (email, password) {
      return account('/auth/v1/token?grant_type=password', { email: email, password: password });
    },
    logOut: async function () {
      var now = session();
      forget();
      if (now) await call('/auth/v1/logout?scope=local', null, now.access).catch(function () {});
    },
    // Only ever returns your own details.
    profile: async function () {
      var r = await call('/rest/v1/profiles?select=name,age,phone,email', null, await token(), 'GET');
      if (r.status === 401) throw loggedOut();
      if (!r.ok) throw new Error('Something went wrong. Please try again.');
      return r.body[0] || null;
    },
    myTrips: function () { return ask('app_my_trips'); },
    // Gives null when there is no group with this code.
    trip: async function (id) {
      return CODE.test(id) ? ask('app_get_trip', { p_code: id }) : null;
    },
    createTrip: function (name) { return ask('app_create_trip', { p_name: name }); },
    join: function (tripId, friendId) { return ask('app_join', { p_code: tripId, p_friend: friendId }); },
    addFriend: function (tripId, name) { return ask('app_add_friend', { p_code: tripId, p_name: name }); },
    // With an id it updates that expense, without one it adds a new one.
    saveExpense: function (tripId, expense) {
      return ask('app_save_expense', {
        p_code: tripId,
        p_expense_id: expense.id || null,
        p_title: expense.title,
        p_amount: expense.amount,
        p_paid_by: expense.paidBy,
        p_split: expense.splitBetween
      });
    },
    deleteExpense: function (tripId, expenseId) {
      return ask('app_delete_expense', { p_code: tripId, p_expense_id: expenseId });
    }
  };
})();
