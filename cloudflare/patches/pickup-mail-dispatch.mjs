export function installPickupDispatch(source) {
  const anchor=' const data=await req.json()';
  if (!source.includes("u.pathname==='/mcx/relay'") || !source.includes('MCX_DELIVERY_VERIFIER') ||
      source.split(anchor).length!==2 || source.includes('pickup-pull')) throw Error('Check the current authenticated relay before applying this patch.');
  return "import {reservePickup,finishPickup} from './confirmed-pickup-mail.mjs';\n"+source.replace(anchor,anchor+
    "\n if(data.op==='pickup-pull')return result({job:reviews?await reservePickup(env.DB):null})"+
    "\n if(data.op==='pickup-finish')return result({ok:await finishPickup(env.DB,data.id,data.state)})");
}
