// The screens. The web address after "#" decides which one shows.
(function () {
  var app = document.getElementById('app');
  var showAll = false;

  // Builds a piece of the page. Typed names are always shown as plain text.
  function el(tag, props) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (key) {
      if (key.indexOf('on') === 0) node.addEventListener(key.slice(2), props[key]);
      else if (key in node) node[key] = props[key];
      else node.setAttribute(key, props[key]);
    });
    Array.prototype.slice.call(arguments, 2).forEach(function add(child) {
      if (Array.isArray(child)) child.forEach(add);
      else if (child !== null && child !== undefined) node.append(child);
    });
    return node;
  }

  function show() {
    app.replaceChildren.apply(app, Array.prototype.slice.call(arguments).filter(Boolean));
  }

  // A form that shows any problem under its fields instead of failing silently.
  function form(props, onSubmit) {
    var error = el('p', { className: 'error', role: 'alert' });
    var node = el('form', props);
    node.addEventListener('submit', function (event) {
      event.preventDefault();
      error.textContent = '';
      try {
        onSubmit();
      } catch (problem) {
        error.textContent = problem.name === 'QuotaExceededError'
          ? 'Could not save: this browser is out of space.'
          : problem.message;
      }
    });
    Array.prototype.slice.call(arguments, 2).forEach(function (child) { node.append(child); });
    return { node: node, error: error };
  }

  function go(path) { location.hash = path; }

  // ---------- Start screen ----------
  function startScreen() {
    var name = el('input', { maxLength: 40, placeholder: 'Goa with the gang', autocomplete: 'off' });
    var create = form({}, function () {
      var value = name.value.trim();
      if (!value) throw new Error('Give your trip a name.');
      go('/trip/' + Store.createTrip(value));
    },
      el('label', { className: 'field' }, 'Trip name', name),
      el('button', { className: 'primary' }, 'Create trip'));
    create.node.append(create.error);

    var trips = Store.trips();
    show(
      el('h1', {}, 'Split with friends'),
      el('p', { className: 'soft' }, 'Add what everyone paid. See who pays whom.'),
      create.node,
      trips.length ? el('h2', {}, 'Your trips') : null,
      trips.length ? el('div', { className: 'card' }, trips.map(function (t) {
        return el('div', { className: 'row' }, el('a', { className: 'name', href: '#/trip/' + t.id }, t.name));
      })) : null
    );
  }

  // ---------- Trip home ----------
  function tripScreen(trip) {
    var names = {};
    trip.friends.forEach(function (f) { names[f.id] = f.name; });
    var total = trip.expenses.reduce(function (sum, e) { return sum + e.amount; }, 0);
    var balances = Money.balances(trip.friends, trip.expenses);
    var payments = Money.settle(balances);
    var count = trip.friends.length;

    var friendName = el('input', { maxLength: 30, placeholder: 'Friend’s name', autocomplete: 'off', 'aria-label': 'Friend’s name' });
    var addFriend = form({ className: 'inline' }, function () {
      var value = friendName.value.trim();
      if (!value) throw new Error('Type a name first.');
      Store.addFriend(trip.id, value);
      render();
      document.querySelector('.inline input').focus();
    }, friendName, el('button', { className: 'secondary' }, 'Add friend'));

    var balanceRows = trip.friends.map(function (f) {
      var b = balances[f.id];
      return el('div', { className: 'row' },
        el('span', { className: 'name' }, f.name),
        b === 0
          ? el('span', { className: 'soft' }, 'settled')
          : el('span', { className: 'money ' + (b > 0 ? 'green' : 'rust') }, (b > 0 ? 'gets back ' : 'owes ') + Money.format(b)));
    });

    var newestFirst = trip.expenses.slice().reverse();
    var visible = showAll ? newestFirst : newestFirst.slice(0, 3);

    var copy = el('button', { type: 'button', className: 'text-button back', onclick: function () {
      var link = location.href;
      var fallback = function () { window.prompt('Copy this link:', link); };
      if (!navigator.clipboard) return fallback();
      navigator.clipboard.writeText(link).then(function () { copy.textContent = 'Link copied'; }, fallback);
    } }, 'Copy trip link');

    show(
      el('a', { className: 'back', href: '#/' }, '‹ All trips'),
      el('header', {},
        el('h1', {}, trip.name),
        el('p', { className: 'soft' }, count + (count === 1 ? ' friend' : ' friends'))),
      el('div', { className: 'card total' },
        el('span', { className: 'soft' }, 'Total spent'),
        el('strong', {}, Money.format(total))),

      el('h2', {}, 'Balances'),
      el('div', { className: 'card' }, balanceRows, addFriend.node, addFriend.error),

      el('h2', {}, 'Settle up'),
      el('div', { className: 'card' }, payments.length
        ? payments.map(function (p) {
            return el('div', { className: 'row' },
              el('span', { className: 'name' }, names[p.from] + ' pays ' + names[p.to]),
              el('span', { className: 'money' }, Money.format(p.amount)));
          })
        : el('div', { className: 'row' }, el('span', { className: 'soft' }, trip.expenses.length ? 'Everyone is settled.' : 'Payments appear once you add expenses.'))),

      el('h2', {}, 'Expenses'),
      trip.expenses.length ? el('div', {},
        visible.map(function (e) {
          return el('button', { type: 'button', className: 'expense row', onclick: function () { go('/trip/' + trip.id + '/edit/' + e.id); } },
            el('span', { className: 'stack' },
              el('span', { className: 'name' }, e.title),
              el('span', { className: 'soft' }, names[e.paidBy] + ' paid · split ' + e.splitBetween.length + (e.splitBetween.length === 1 ? ' way' : ' ways'))),
            el('span', { className: 'money' }, Money.format(e.amount)));
        }),
        newestFirst.length > 3 ? el('button', { type: 'button', className: 'text-button', onclick: function () { showAll = !showAll; render(); } },
          showAll ? 'Show fewer' : 'See all ' + newestFirst.length + ' expenses') : null,
        el('p', { className: 'soft' }, 'Tap an expense to change or delete it.')
      ) : el('p', { className: 'soft' }, 'No expenses yet.'),

      copy,
      el('p', { className: 'soft' }, 'For now, your trips are saved in this browser only, so the link won’t open them on another phone.'),

      el('div', { className: 'bottom' },
        el('button', { type: 'button', className: 'primary', onclick: function () {
          if (!count) {
            addFriend.error.textContent = 'Add at least one friend first.';
            friendName.focus();
            return;
          }
          go('/trip/' + trip.id + '/add');
        } }, 'Add expense'))
    );
  }

  // ---------- Add or change an expense ----------
  function expenseScreen(trip, expense) {
    var home = '/trip/' + trip.id;
    var title = el('input', { maxLength: 60, value: expense ? expense.title : '', placeholder: 'Dinner, cab, hotel', autocomplete: 'off' });
    var amount = el('input', { inputMode: 'numeric', value: expense ? String(expense.amount) : '', placeholder: '1200', autocomplete: 'off' });
    var paidBy = el('select', {},
      el('option', { value: '' }, 'Choose who paid'),
      trip.friends.map(function (f) { return el('option', { value: f.id }, f.name); }));
    paidBy.value = expense ? expense.paidBy : '';

    var boxes = trip.friends.map(function (f) {
      return el('input', { type: 'checkbox', value: f.id, checked: expense ? expense.splitBetween.indexOf(f.id) >= 0 : true });
    });

    var save = form({}, function () {
      var what = title.value.trim();
      var rupees = Money.parse(amount.value);
      var split = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
      if (!what) throw new Error('Say what it was for.');
      if (rupees === null) throw new Error('Enter the amount in whole rupees, like 1200.');
      if (!paidBy.value) throw new Error('Choose who paid.');
      if (!split.length) throw new Error('Tick at least one person to split between.');
      Store.saveExpense(trip.id, { id: expense && expense.id, title: what, amount: rupees, paidBy: paidBy.value, splitBetween: split });
      go(home);
    },
      el('label', { className: 'field' }, 'What was it for?', title),
      el('label', { className: 'field' }, 'Amount (₹)', amount),
      el('label', { className: 'field' }, 'Who paid?', paidBy),
      el('fieldset', {},
        el('legend', {}, 'Split equally between'),
        trip.friends.map(function (f, i) { return el('label', { className: 'tick' }, boxes[i], f.name); })));
    save.node.append(save.error, el('button', { className: 'primary' }, 'Save expense'));

    show(
      el('a', { className: 'back', href: '#' + home }, '‹ Back'),
      el('h1', {}, expense ? 'Change expense' : 'Add expense'),
      save.node,
      expense ? el('button', { type: 'button', className: 'text-button rust', onclick: function () {
        if (!window.confirm('Are you sure you want to delete "' + expense.title + '"?')) return;
        Store.deleteExpense(trip.id, expense.id);
        go(home);
      } }, 'Delete expense') : null,
      el('div', { className: 'bottom' })
    );
  }

  // ---------- Which screen ----------
  function render() {
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    if (parts[0] !== 'trip') return startScreen();

    var trip = Store.trip(parts[1]);
    if (!trip) {
      return show(
        el('h1', {}, 'Trip not found'),
        el('p', {}, 'This trip isn’t saved in this browser. For now, a link only works where the trip was created.'),
        el('a', { href: '#/' }, 'Create a new trip'));
    }
    if (parts[2] === 'add' && trip.friends.length) return expenseScreen(trip, null);
    if (parts[2] === 'edit') {
      var expense = trip.expenses.filter(function (e) { return e.id === parts[3]; })[0];
      if (expense) return expenseScreen(trip, expense);
    }
    tripScreen(trip);
  }

  window.addEventListener('hashchange', function () {
    if (location.hash.split('/').length <= 3) window.scrollTo(0, 0);
    render();
  });
  // Another tab saved something: refresh, unless a form is being filled in.
  window.addEventListener('storage', function () {
    if (!/\/(add|edit)/.test(location.hash)) render();
  });
  render();
})();
