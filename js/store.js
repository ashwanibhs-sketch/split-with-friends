// Saving and loading. Version 1 keeps everything in this browser.
// The online step replaces this file; the rest of the app stays.
var Store = (function () {
  var KEY = 'split-with-friends';

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function read() {
    var text = localStorage.getItem(KEY);
    if (!text) return { trips: {} };
    try {
      var data = JSON.parse(text);
      if (data && data.trips) return data;
    } catch (e) { /* handled below */ }
    // Unreadable data: keep a copy before anything can overwrite it.
    localStorage.setItem(KEY + '-damaged-copy', text);
    return { trips: {} };
  }

  function write(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  // Reads the latest saved copy, changes one trip, saves it.
  function change(tripId, edit) {
    var data = read();
    var trip = data.trips[tripId];
    if (!trip) throw new Error('This trip no longer exists.');
    edit(trip);
    write(data);
  }

  return {
    trips: function () {
      var trips = read().trips;
      return Object.keys(trips).map(function (id) { return trips[id]; }).reverse();
    },
    trip: function (id) {
      var trips = read().trips;
      return Object.prototype.hasOwnProperty.call(trips, id) ? trips[id] : null;
    },
    createTrip: function (name) {
      var data = read();
      var id = newId();
      data.trips[id] = { id: id, name: name, friends: [], expenses: [] };
      write(data);
      return id;
    },
    addFriend: function (tripId, name) {
      change(tripId, function (trip) {
        var taken = trip.friends.some(function (f) {
          return f.name.toLowerCase() === name.toLowerCase();
        });
        if (taken) throw new Error(name + ' is already on this trip.');
        trip.friends.push({ id: newId(), name: name });
      });
    },
    // With an id it updates that expense, without one it adds a new one.
    saveExpense: function (tripId, expense) {
      change(tripId, function (trip) {
        if (!expense.id) {
          expense.id = newId();
          trip.expenses.push(expense);
          return;
        }
        var i = trip.expenses.findIndex(function (e) { return e.id === expense.id; });
        if (i < 0) throw new Error('This expense was already deleted.');
        trip.expenses[i] = expense;
      });
    },
    deleteExpense: function (tripId, expenseId) {
      change(tripId, function (trip) {
        trip.expenses = trip.expenses.filter(function (e) { return e.id !== expenseId; });
      });
    }
  };
})();
