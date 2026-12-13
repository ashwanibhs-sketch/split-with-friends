// The screens. The web address after "#" decides which one shows.
(function () {
  var app = document.getElementById('app');
  var LIVE = 'https://split-with-friends-henna.vercel.app/';
  var showAll = false;
  var mode = 'signup';
  var turn = 0;
  var shown = null;

  // ---------- Building blocks ----------
  // Builds a piece of the page. Typed names are always shown as plain text.
  function el(tag, props) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (key) {
      if (key.indexOf('on') === 0) node.addEventListener(key.slice(2), props[key]);
      else if (key in node && key !== 'list') node[key] = props[key];
      else node.setAttribute(key, props[key]);
    });
    Array.prototype.slice.call(arguments, 2).forEach(function add(child) {
      if (Array.isArray(child)) child.forEach(add);
      else if (child !== null && child !== undefined && child !== false) node.append(child);
    });
    return node;
  }

  function show() {
    // Lists of items are flattened, and empty places left out.
    app.replaceChildren.apply(app, Array.prototype.slice.call(arguments).flat().filter(Boolean));
  }

  function go(path) { location.hash = path; }

  // A coloured circle with the person's initial. The colour follows the name.
  function avatar(name, extra) {
    var sum = 0;
    for (var i = 0; i < name.length; i++) sum += name.charCodeAt(i);
    return el('span', { className: 'avatar c' + (sum % 5) + (extra ? ' ' + extra : ''), 'aria-hidden': 'true' }, name.charAt(0).toUpperCase());
  }

  function faces(friends) {
    return el('span', { className: 'faces' },
      friends.slice(0, 4).map(function (f) { return avatar(f.name, 'small'); }),
      friends.length > 4 ? el('span', { className: 'avatar small more' }, '+' + (friends.length - 4)) : null);
  }

  function signed(amount) {
    return (amount > 0 ? '+' : amount < 0 ? '−' : '') + Money.format(amount);
  }
  function standing(amount) {
    if (amount === 0) return el('span', { className: 'tag' }, 'settled');
    return el('span', { className: 'money ' + (amount > 0 ? 'green' : 'red') },
      (amount > 0 ? 'gets back ' : 'owes ') + Money.format(amount));
  }

  function topBar(back, title, sub, action) {
    return el('header', { className: 'top' },
      back ? el('a', { className: 'round', href: back, 'aria-label': 'Back' }, '←') : null,
      el('div', { className: 'grow' }, el('h1', {}, title), sub ? el('p', { className: 'soft' }, sub) : null),
      action || null);
  }

  function field(label, input, hint) {
    return el('label', { className: 'field' }, label, input, hint ? el('span', { className: 'soft' }, hint) : null);
  }

  // A form waits for saving to finish, and can't be sent twice.
  function form(props, onSubmit) {
    var error = el('p', { className: 'error', role: 'alert' });
    var node = el('form', props);
    var busy = false;
    node.noValidate = true;
    node.addEventListener('submit', async function (event) {
      event.preventDefault();
      if (busy) return;
      busy = true;
      error.textContent = '';
      var button = event.submitter || node.querySelector('button');
      button.disabled = true;
      try {
        await onSubmit();
      } catch (problem) {
        if (problem.loggedOut) return render();
        error.textContent = problem.message;
      } finally {
        button.disabled = false;
        busy = false;
      }
    });
    Array.prototype.slice.call(arguments, 2).forEach(function (child) { node.append(child); });
    return { node: node, error: error };
  }

  // ---------- Sign up and log in ----------
  function welcomeScreen() {
    var invited = location.hash.indexOf('#/trip/') === 0;
    var joining = mode === 'signup';
    var name = el('input', { maxLength: 30, autocomplete: 'name', placeholder: 'Asha Verma' });
    var age = el('input', { inputMode: 'numeric', maxLength: 3, placeholder: '22' });
    var phone = el('input', { type: 'tel', autocomplete: 'tel', maxLength: 18, placeholder: '98765 43210' });
    var email = el('input', { type: 'email', autocomplete: 'email', maxLength: 100, placeholder: 'you@example.com' });
    var password = el('input', { type: 'password', autocomplete: joining ? 'new-password' : 'current-password', maxLength: 72 });

    var f = form({ className: 'card pop' }, async function () {
      var mail = email.value.trim();
      if (joining) {
        var person = {
          name: name.value.trim(),
          age: Number(age.value.trim()),
          phone: phone.value.replace(/[\s()-]/g, ''),
          email: mail,
          password: password.value
        };
        if (!person.name) throw new Error('Tell us your name.');
        if (!/^\d{1,3}$/.test(age.value.trim()) || person.age > 120) throw new Error('Enter your age in years.');
        if (person.age < 18) throw new Error('Sorry, you need to be 18 or older to join.');
        if (!/^\+?\d{10,15}$/.test(person.phone)) throw new Error('Enter a phone number with at least 10 digits.');
        if (!/^\S+@\S+\.\S+$/.test(mail)) throw new Error('Enter your email address.');
        if (person.password.length < 8) throw new Error('Choose a password of at least 8 characters.');
        await Store.signUp(person);
      } else {
        if (!mail || !password.value) throw new Error('Enter your email and password.');
        await Store.logIn(mail, password.value);
      }
      render();
    });
    if (joining) {
      f.node.append(
        field('Your name', name),
        el('div', { className: 'pair' }, field('Age', age), field('Phone number', phone)));
    }
    f.node.append(
      field('Email', email),
      field('Password', password, joining ? 'At least 8 characters' : null),
      f.error,
      el('button', { className: 'primary' }, joining ? 'Create my account' : 'Log in'));

    var pick = function (value, label) {
      return el('button', { type: 'button', className: mode === value ? 'on' : '', 'aria-pressed': String(mode === value),
        onclick: function () { mode = value; render(); } }, label);
    };

    show(
      el('div', { className: 'hero welcome' },
        el('p', { className: 'brand' }, 'Split with friends'),
        el('h1', {}, invited ? 'You’re invited!' : 'Split the trip, not the friendship.'),
        el('p', {}, invited ? 'Sign up or log in to join your group.' : 'Add what everyone paid. We work out who pays whom.')),
      el('div', { className: 'switch' }, pick('signup', 'Sign up'), pick('login', 'Log in')),
      f.node,
      joining ? el('p', { className: 'soft center' }, 'We keep your name, age, phone and email to run your account. Friends see only your name.') : null
    );
  }

  // ---------- Home ----------
  function homeScreen(me, trips) {
    var owed = 0, owe = 0;
    var mine = trips.map(function (t) {
      var net = Money.balances(t.friends, t.expenses)[t.me];
      if (net > 0) owed += net; else owe -= net;
      return { trip: t, net: net };
    });
    var first = me ? me.name.split(' ')[0] : 'there';

    show(
      el('header', { className: 'top' },
        el('a', { className: 'avatar-link', href: '#/profile', 'aria-label': 'Your profile' }, avatar(me ? me.name : '?')),
        el('div', { className: 'grow' }, el('p', { className: 'soft' }, 'Hey ' + first), el('h1', {}, 'Your groups'))),
      el('div', { className: 'hero' },
        el('span', { className: 'label' }, 'Net balance'),
        el('strong', { className: 'big' }, signed(owed - owe)),
        el('div', { className: 'pair' },
          el('div', { className: 'mini' }, el('span', {}, 'Owed to you'), el('b', { className: 'green' }, Money.format(owed))),
          el('div', { className: 'mini' }, el('span', {}, 'You owe'), el('b', { className: 'red' }, Money.format(owe))))),
      mine.length ? mine.map(function (m) {
        return el('a', { className: 'card tap group', href: '#/trip/' + m.trip.id },
          el('span', { className: 'stack grow' },
            el('span', { className: 'name' }, m.trip.name),
            el('span', { className: 'soft' }, m.trip.friends.length + (m.trip.friends.length === 1 ? ' friend' : ' friends')),
            faces(m.trip.friends)),
          el('span', { className: 'money ' + (m.net > 0 ? 'green' : m.net < 0 ? 'red' : '') }, m.net ? signed(m.net) : 'settled'));
      }) : el('div', { className: 'card empty' }, el('b', {}, 'No groups yet'), el('p', { className: 'soft' }, 'Start one for your next trip, flat or night out.')),
      el('div', { className: 'bottom' }, el('a', { className: 'primary', href: '#/new' }, '+ New group'))
    );
  }

  function newGroupScreen() {
    var name = el('input', { maxLength: 40, placeholder: 'Goa with the gang', autocomplete: 'off' });
    var f = form({ className: 'card pop' }, async function () {
      var value = name.value.trim();
      if (!value) throw new Error('Give your group a name.');
      go('/trip/' + await Store.createTrip(value));
    }, field('What’s it called?', name));
    f.node.append(f.error, el('button', { className: 'primary' }, 'Create group'));
    show(topBar('#/', 'New group'), f.node,
      el('p', { className: 'soft center' }, 'Next, add your friends and share the invite link.'));
  }

  function profileScreen(me) {
    var row = function (label, value) {
      return el('div', { className: 'row' }, el('span', { className: 'soft' }, label), el('span', { className: 'name' }, value));
    };
    show(
      topBar('#/', 'Your profile', 'Only you can see these details'),
      me ? el('div', { className: 'card list' }, row('Name', me.name), row('Age', String(me.age)), row('Phone', me.phone), row('Email', me.email)) : null,
      el('button', { type: 'button', className: 'secondary', onclick: async function () {
        await Store.logOut();
        mode = 'login';
        go('/');
        render();
      } }, 'Log out')
    );
  }

  // ---------- Opening an invite link ----------
  function joinScreen(trip) {
    var error = el('p', { className: 'error', role: 'alert' });
    var join = async function (friendId, event) {
      var button = event.currentTarget;
      button.disabled = true;
      try {
        await Store.join(trip.id, friendId);
        render();
      } catch (problem) {
        if (problem.loggedOut) return render();
        error.textContent = problem.message;
        button.disabled = false;
      }
    };
    show(
      topBar('#/', trip.name, 'You’ve been invited'),
      trip.unclaimed.length ? el('h2', {}, 'Is one of these you?') : null,
      trip.unclaimed.map(function (f) {
        return el('button', { type: 'button', className: 'card tap group', onclick: function (e) { join(f.id, e); } },
          avatar(f.name), el('span', { className: 'name grow' }, f.name), el('span', { className: 'tag' }, 'That’s me'));
      }),
      error,
      el('button', { type: 'button', className: 'primary', onclick: function (e) { join(null, e); } },
        trip.unclaimed.length ? 'No, join as someone new' : 'Join this group')
    );
  }

  // ---------- A group ----------
  function tripScreen(trip) {
    var names = {};
    trip.friends.forEach(function (f) { names[f.id] = f.name; });
    var total = trip.expenses.reduce(function (sum, e) { return sum + e.amount; }, 0);
    var balances = Money.balances(trip.friends, trip.expenses);
    var payments = Money.settle(balances);
    var count = trip.friends.length;
    var mine = balances[trip.me];

    var friendName = el('input', { maxLength: 30, placeholder: 'Friend’s name', autocomplete: 'off', 'aria-label': 'Friend’s name' });
    var addFriend = form({ className: 'inline' }, async function () {
      var value = friendName.value.trim();
      if (!value) throw new Error('Type a name first.');
      await Store.addFriend(trip.id, value);
      friendName.value = '';
      await render();
      var next = document.querySelector('.inline input');
      if (next) next.focus();
    }, friendName, el('button', { className: 'secondary' }, 'Add friend'));

    var newestFirst = trip.expenses.slice().reverse();
    var visible = showAll ? newestFirst : newestFirst.slice(0, 3);

    var copy = el('button', { type: 'button', className: 'pink', onclick: function () {
      var base = location.protocol === 'file:' ? LIVE : location.origin + location.pathname;
      var link = base + '#/trip/' + trip.id;
      var fallback = function () { window.prompt('Copy this link:', link); };
      if (!navigator.clipboard) return fallback();
      navigator.clipboard.writeText(link).then(function () { copy.textContent = 'Link copied ✓'; }, fallback);
    } }, 'Invite link');

    // A refresh must not wipe a name that is half typed.
    var typed = document.querySelector('.inline input');
    var keepFocus = false;
    friendName.setAttribute('data-trip', trip.id);
    if (typed && typed.getAttribute('data-trip') === trip.id) {
      friendName.value = typed.value;
      keepFocus = typed === document.activeElement;
    }

    show(
      topBar('#/', trip.name, count + (count === 1 ? ' friend' : ' friends'), copy),
      el('div', { className: 'hero' },
        el('div', { className: 'between' }, el('span', { className: 'label' }, 'Total spent'), faces(trip.friends)),
        el('strong', { className: 'big' }, Money.format(total)),
        el('div', { className: 'mini wide' }, el('span', {}, 'Your balance'),
          el('b', { className: mine > 0 ? 'green' : mine < 0 ? 'red' : '' }, mine ? signed(mine) : 'settled'))),

      el('h2', {}, 'Who pays whom'),
      payments.length
        ? payments.map(function (p) {
            return el('div', { className: 'card group' },
              avatar(names[p.from]),
              el('span', { className: 'name grow' }, names[p.from] + ' pays ' + names[p.to]),
              el('span', { className: 'money' }, Money.format(p.amount)));
          })
        : el('div', { className: 'card empty' }, el('p', { className: 'soft' }, trip.expenses.length ? 'Everyone is settled.' : 'Payments appear once you add expenses.')),

      el('h2', {}, 'Balances'),
      el('div', { className: 'card list' },
        trip.friends.map(function (f) {
          return el('div', { className: 'row' },
            avatar(f.name, 'small'),
            el('span', { className: 'name grow' }, f.name + (f.id === trip.me ? ' (you)' : '')),
            standing(balances[f.id]));
        }),
        addFriend.node, addFriend.error),

      el('h2', {}, 'Expenses'),
      newestFirst.length ? visible.map(function (e) {
        return el('button', { type: 'button', className: 'card tap group expense', onclick: function () { go('/trip/' + trip.id + '/edit/' + e.id); } },
          avatar(names[e.paidBy]),
          el('span', { className: 'stack grow' },
            el('span', { className: 'name' }, e.title),
            el('span', { className: 'soft' }, names[e.paidBy] + ' paid · split ' + e.splitBetween.length + (e.splitBetween.length === 1 ? ' way' : ' ways'))),
          el('span', { className: 'money' }, Money.format(e.amount)));
      }) : el('div', { className: 'card empty' }, el('p', { className: 'soft' }, 'No expenses yet.')),
      newestFirst.length > 3 ? el('button', { type: 'button', className: 'text-button', onclick: function () { showAll = !showAll; render(); } },
        showAll ? 'Show fewer' : 'See all ' + newestFirst.length + ' expenses') : null,
      newestFirst.length ? el('p', { className: 'soft center' }, 'Tap an expense to change or delete it.') : null,

      el('div', { className: 'bottom' },
        el('button', { type: 'button', className: 'primary', onclick: function () { go('/trip/' + trip.id + '/add'); } }, '+ Add expense'))
    );
    if (keepFocus) friendName.focus();
  }

  // ---------- Add or change an expense ----------
  function expenseScreen(trip, expense) {
    var home = '/trip/' + trip.id;
    var title = el('input', { maxLength: 60, value: expense ? expense.title : '', placeholder: 'Dinner, cab, hotel', autocomplete: 'off' });
    var amount = el('input', { className: 'amount', inputMode: 'numeric', value: expense ? String(expense.amount) : '', placeholder: '0', autocomplete: 'off' });
    var payers = trip.friends.map(function (f) {
      return el('input', { type: 'radio', name: 'payer', value: f.id, checked: !!expense && expense.paidBy === f.id });
    });
    var boxes = trip.friends.map(function (f) {
      return el('input', { type: 'checkbox', value: f.id, checked: expense ? expense.splitBetween.indexOf(f.id) >= 0 : true });
    });
    var chips = function (legend, inputs) {
      return el('fieldset', {}, el('legend', {}, legend), el('div', { className: 'chips' },
        trip.friends.map(function (f, i) {
          return el('label', { className: 'chip' }, inputs[i], el('span', {}, avatar(f.name, 'small'), f.name));
        })));
    };

    var save = form({ className: 'card pop' }, async function () {
      var what = title.value.trim();
      var rupees = Money.parse(amount.value);
      var payer = payers.filter(function (p) { return p.checked; })[0];
      var split = boxes.filter(function (b) { return b.checked; }).map(function (b) { return b.value; });
      if (!what) throw new Error('Say what it was for.');
      if (rupees === null) throw new Error('Enter the amount in whole rupees, like 1200.');
      if (!payer) throw new Error('Choose who paid.');
      if (!split.length) throw new Error('Tick at least one person to split between.');
      await Store.saveExpense(trip.id, { id: expense && expense.id, title: what, amount: rupees, paidBy: payer.value, splitBetween: split });
      go(home);
    },
      field('Amount (₹)', amount),
      field('What was it for?', title),
      chips('Who paid?', payers),
      chips('Split equally between', boxes));
    save.node.append(save.error, el('button', { className: 'primary' }, 'Save expense'));

    show(
      topBar('#' + home, expense ? 'Change expense' : 'Add expense', trip.name),
      save.node,
      expense ? el('button', { type: 'button', className: 'text-button red', onclick: async function (event) {
        if (!window.confirm('Are you sure you want to delete "' + expense.title + '"?')) return;
        var button = event.currentTarget;
        button.disabled = true;
        try {
          await Store.deleteExpense(trip.id, expense.id);
          go(home);
        } catch (problem) {
          if (problem.loggedOut) return render();
          save.error.textContent = problem.message;
          button.disabled = false;
        }
      } }, 'Delete expense') : null
    );
  }

  // ---------- Which screen ----------
  async function render() {
    var mine = ++turn;
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    if (!Store.signedIn()) {
      shown = null;
      return welcomeScreen();
    }

    // Say "Loading" on a new screen; a refresh keeps the old one until ready.
    if (shown !== location.hash) show(el('p', { className: 'soft center loading', 'data-loading': 'yes' }, 'Loading…'));
    var draw;
    try {
      if (parts[0] === 'trip') {
        var trip = await Store.trip(parts[1] || '');
        draw = function () {
          if (!trip) return show(topBar('#/', 'Group not found'), el('p', { className: 'soft' }, 'Check that you have the whole link.'));
          if (!trip.me) return joinScreen(trip);
          if (parts[2] === 'add') return expenseScreen(trip, null);
          if (parts[2] === 'edit') {
            var expense = trip.expenses.filter(function (e) { return e.id === parts[3]; })[0];
            if (expense) return expenseScreen(trip, expense);
          }
          tripScreen(trip);
        };
      } else if (parts[0] === 'new') {
        draw = newGroupScreen;
      } else if (parts[0] === 'profile') {
        var profile = await Store.profile();
        draw = function () { profileScreen(profile); };
      } else {
        var both = await Promise.all([Store.profile(), Store.myTrips()]);
        draw = function () { homeScreen(both[0], both[1]); };
      }
    } catch (problem) {
      if (mine !== turn) return;
      shown = null;
      if (problem.loggedOut) { mode = 'login'; return welcomeScreen(); }
      return show(
        topBar('#/', 'Oops'),
        el('p', { className: 'error', role: 'alert' }, problem.message),
        el('button', { type: 'button', className: 'primary', onclick: render }, 'Try again'));
    }
    // Ignore the answer if the screen has changed while waiting.
    if (mine !== turn) return;
    shown = location.hash;
    draw();
  }

  window.addEventListener('hashchange', function () {
    window.scrollTo(0, 0);
    render();
  });
  // Coming back to the app: fetch what others added, unless something is being typed.
  document.addEventListener('visibilitychange', function () {
    var typing = document.querySelector('.inline input');
    if (document.visibilityState === 'visible' && Store.signedIn() && !/\/(add|edit)|new/.test(location.hash) && !(typing && typing.value)) render();
  });
  render();
})();
