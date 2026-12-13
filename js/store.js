// Saving and loading. Trips live online, in Supabase.
var Store = (function () {
  // Both values are meant to be public: see CLAUDE.md. Never put a secret key here.
  var URL_BASE = 'https://wolqxjxuclyvnbnytldw.supabase.co';
  var PUBLIC_KEY = 'sb_publishable_2kTrdDtF5_-_AdyH_8hFlw_-r2HQzra';
  // This browser remembers which trips it has opened, for the "Your trips" list.
  var SEEN = 'split-with-friends-online';
  var CODE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var OFFLINE = 'Could not reach the server. Check your internet and try again.';

  // Makes one of the fixed requests the database allows.
  async function ask(request, values) {
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 15000);
    var response, body;
    try {
      response = await fetch(URL_BASE + '/rest/v1/rpc/' + request, {
        method: 'POST',
        headers: { apikey: PUBLIC_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
        signal: stop.signal
      });
      var text = await response.text();
      body = text ? JSON.parse(text) : null;
    } catch (problem) {
      throw new Error(OFFLINE);
    } finally {
      clearTimeout(timer);
    }
    if (!response.ok) {
      // P0001 marks a message written for people to read.
      throw new Error(body && body.code === 'P0001' ? body.message : 'Something went wrong. Please try again.');
    }
    return body;
  }

  function seen() {
    try {
      var list = JSON.parse(localStorage.getItem(SEEN));
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  }

  function remember(id, name) {
    var list = seen().filter(function (t) { return t.id !== id; });
    list.unshift({ id: id, name: name });
    // Only a convenience list, so a full or blocked browser store is not an error.
    try { localStorage.setItem(SEEN, JSON.stringify(list)); } catch (e) {}
  }

  return {
    trips: seen,
    // Gives null when there is no trip with this code.
    trip: async function (id) {
      if (!CODE.test(id)) return null;
      var trip = await ask('get_trip', { p_code: id });
      if (trip) remember(trip.id, trip.name);
      return trip;
    },
    createTrip: async function (name) {
      var id = await ask('create_trip', { p_name: name });
      remember(id, name);
      return id;
    },
    addFriend: function (tripId, name) {
      return ask('add_friend', { p_code: tripId, p_name: name });
    },
    // With an id it updates that expense, without one it adds a new one.
    saveExpense: function (tripId, expense) {
      return ask('save_expense', {
        p_code: tripId,
        p_expense_id: expense.id || null,
        p_title: expense.title,
        p_amount: expense.amount,
        p_paid_by: expense.paidBy,
        p_split: expense.splitBetween
      });
    },
    deleteExpense: function (tripId, expenseId) {
      return ask('delete_expense', { p_code: tripId, p_expense_id: expenseId });
    }
  };
})();
