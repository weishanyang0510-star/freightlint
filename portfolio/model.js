"use strict";
const baseInputs = Object.freeze({
  units:12, distance:60, speed:10, downtime:25, load:6,
  rate:48000, mobilisation:72000, handling:2000, premium:15000,
  slotsA:4, slotsB:3, hoursA:14, hoursB:6
});
function compare(x) {
  const option = (slots,hours,extra) => {
    const trips = Math.ceil(x.units/slots);
    const sailing = trips*2*x.distance/x.speed/24;
    const port = trips*x.load/24;
    const work = x.units*hours/24;
    const wait = work*(x.downtime/(100-x.downtime));
    const days = sailing + port + work + wait;
    const hire = days*x.rate;
    const prep = x.units*(x.handling+extra);
    const cost = hire+prep+x.mobilisation;
    return {trips,sailing,port,work,wait,days,hire,prep,cost,unitCost:cost/x.units,
      parts:[x.mobilisation,prep,(sailing+port)*x.rate,work*x.rate,wait*x.rate]};
  };
  const a = option(x.slotsA,x.hoursA,0), b = option(x.slotsB,x.hoursB,x.premium);
  const delta = a.cost-b.cost;
  const maxPremium = (a.hire-b.hire)/x.units;
  const maxRate = (a.cost-b.prep-x.mobilisation)/b.days;
  return {a,b,delta,maxPremium,maxRate};
}
if(typeof module !== "undefined") module.exports={baseInputs,compare};
