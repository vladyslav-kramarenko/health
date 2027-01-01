// Two separated thresholds stop the sticky date navigator from oscillating
// near the header. Measurements come from a stationary layout sentinel,
// never from an animated element or from the changing sticky bar itself.
export function compactState(current,mobile,triggerTop,headerBottom){
 if(!mobile||!Number.isFinite(triggerTop)||!Number.isFinite(headerBottom))return false;
 const distance=triggerTop-headerBottom;
 return current?distance<24:distance<=-14;
}
