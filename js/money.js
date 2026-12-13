// The sums. Whole rupees only. Nothing here touches the screen or storage.
var Money = {
  format: function (amount) {
    return '₹' + Math.abs(amount).toLocaleString('en-IN');
  },

  // Turns what someone typed into whole rupees, or null if it is not valid.
  parse: function (text) {
    var clean = String(text).replace(/[,\s₹]/g, '');
    if (!/^\d{1,9}$/.test(clean)) return null;
    var amount = Number(clean);
    return amount > 0 ? amount : null;
  },

  // Equal split. Leftover rupees go one each to the first people listed.
  shares: function (amount, ids) {
    var base = Math.floor(amount / ids.length);
    var extra = amount - base * ids.length;
    var result = {};
    ids.forEach(function (id, i) {
      result[id] = base + (i < extra ? 1 : 0);
    });
    return result;
  },

  // Positive: gets money back. Negative: owes money.
  balances: function (friends, expenses) {
    var result = {};
    friends.forEach(function (f) { result[f.id] = 0; });
    expenses.forEach(function (e) {
      result[e.paidBy] += e.amount;
      var shares = Money.shares(e.amount, e.splitBetween);
      e.splitBetween.forEach(function (id) { result[id] -= shares[id]; });
    });
    return result;
  },

  // Who pays whom: the biggest debtor pays the biggest creditor, and repeat.
  // This never needs more than (number of people - 1) payments.
  settle: function (balances) {
    var left = Object.keys(balances).map(function (id) {
      return { id: id, amount: balances[id] };
    });
    var payments = [];
    for (;;) {
      left.sort(function (a, b) { return b.amount - a.amount; });
      var creditor = left[0];
      var debtor = left[left.length - 1];
      if (!creditor || creditor.amount <= 0 || debtor.amount >= 0) return payments;
      var amount = Math.min(creditor.amount, -debtor.amount);
      payments.push({ from: debtor.id, to: creditor.id, amount: amount });
      creditor.amount -= amount;
      debtor.amount += amount;
    }
  }
};
