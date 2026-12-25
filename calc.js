(function (root) {
  function toNumber(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
    var text = String(value == null ? "" : value).trim().replace(/,/g, "");
    if (!text) return NaN;
    var n = Number(text);
    return Number.isFinite(n) ? n : NaN;
  }

  function roundMoney(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  function zakat(input) {
    var sales = toNumber(input && input.sales);
    var returns = toNumber(input && input.returns);
    var paid = toNumber(input && input.paid);
    if (![sales, returns, paid].every(Number.isFinite)) {
      return { ok: false, error: "أدخل أرقاماً صحيحة في كل الحقول." };
    }
    if (sales < 0 || returns < 0 || paid < 0) {
      return { ok: false, error: "لا يمكن إدخال قيم سالبة." };
    }
    var netSales = roundMoney(sales - returns);
    var due = roundMoney(netSales * 0.025);
    var remaining = roundMoney(due - paid);
    return {
      ok: true,
      sales: sales,
      returns: returns,
      paid: paid,
      netSales: netSales,
      due: due,
      remaining: remaining,
      surplus: remaining < 0 ? roundMoney(Math.abs(remaining)) : 0,
    };
  }

  function margin(input) {
    var cost = toNumber(input && input.cost);
    var price = toNumber(input && input.price);
    if (![cost, price].every(Number.isFinite)) {
      return { ok: false, error: "أدخل تكلفة وسعر بيع صحيحين." };
    }
    if (cost < 0 || price < 0) {
      return { ok: false, error: "لا يمكن إدخال قيم سالبة." };
    }
    var profit = roundMoney(price - cost);
    var marginPct = price === 0 ? 0 : roundMoney((profit / price) * 100);
    var markupPct = cost === 0 ? 0 : roundMoney((profit / cost) * 100);
    return { ok: true, cost: cost, price: price, profit: profit, marginPct: marginPct, markupPct: markupPct };
  }

  function convert(input) {
    var amount = toNumber(input && input.amount);
    var fromRate = toNumber(input && input.fromRate);
    var toRate = toNumber(input && input.toRate);
    if (![amount, fromRate, toRate].every(Number.isFinite)) {
      return { ok: false, error: "أدخل المبلغ وأسعار الصرف يدوياً." };
    }
    if (amount < 0 || fromRate <= 0 || toRate <= 0) {
      return { ok: false, error: "المبلغ لا يكون سالباً، وأسعار الصرف يجب أن تكون أكبر من صفر." };
    }
    var inUsd = amount / fromRate;
    var result = roundMoney(inUsd * toRate);
    return { ok: true, amount: amount, result: result };
  }

  var api = { toNumber: toNumber, roundMoney: roundMoney, zakat: zakat, margin: margin, convert: convert };
  root.StudioCalc = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
