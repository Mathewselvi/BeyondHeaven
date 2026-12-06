const { toUtcDay, nightsBetween, addDays, toIsoDay } = require('./dates');

const MEAL_PLANS = ['EP', 'CP', 'MAP'];

/** Nightly room rate for a meal plan. CP (breakfast) is the base `price`. */
function baseNightlyRate(room, mealPlan) {
    const cp = Number(room.price) || 0;
    if (mealPlan === 'EP') return Number(room.priceEP) || cp;
    if (mealPlan === 'MAP') return Number(room.priceMAP) || cp;
    return cp;
}

function specialRateFor(room, dayKey) {
    return (room.specialPrices || []).find((sp) => {
        const start = toIsoDay(toUtcDay(sp.startDate));
        const end = toIsoDay(toUtcDay(sp.endDate));
        return start && end && dayKey >= start && dayKey <= end;
    });
}

/**
 * Price a stay night by night. This is the single source of truth for what a
 * guest pays; the browser only ever displays the quote returned by the API.
 */
function quoteStay({ room, checkIn, checkOut, mealPlan = 'CP', extraBeds = 0 }) {
    const start = toUtcDay(checkIn);
    const end = toUtcDay(checkOut);
    const nights = nightsBetween(start, end);
    const plan = MEAL_PLANS.includes(mealPlan) ? mealPlan : 'CP';
    const beds = Math.max(0, Number(extraBeds) || 0);

    let total = 0;
    for (let i = 0; i < nights; i++) {
        const dayKey = toIsoDay(addDays(start, i));
        const special = specialRateFor(room, dayKey);

        let nightly = baseNightlyRate(room, plan);
        if (special) {
            if (plan === 'EP' && special.priceEP) nightly = Number(special.priceEP);
            else if (plan === 'MAP' && special.priceMAP) nightly = Number(special.priceMAP);
            else if (plan === 'CP' && special.price) nightly = Number(special.price);
        }

        let extraBedRate = Number(room.priceExtraBed) || 0;
        if (special && special.priceExtraBed) extraBedRate = Number(special.priceExtraBed);

        total += nightly + extraBedRate * beds;
    }

    return {
        nights: Math.max(0, nights),
        mealPlan: plan,
        extraBeds: beds,
        nightlyRate: baseNightlyRate(room, plan),
        extraBedRate: Number(room.priceExtraBed) || 0,
        total: Math.max(0, Math.round(total))
    };
}

module.exports = { MEAL_PLANS, baseNightlyRate, quoteStay };
