import React from 'react';
import { ALL_ELIGIBLE, offersForChoice, planGroups, usableWebsiteOffer, type WebsiteOffer } from '../../shared/business/offers';

export function WebsiteOfferPicker({ offers, strategy, selectedId, confirmed, loading, onSelect, onConfirm }: {
  offers: WebsiteOffer[]; strategy: string; selectedId: string; confirmed: boolean; loading: boolean;
  onSelect: (id: string) => void; onConfirm: (value: boolean) => void;
}) {
  const usable = offers.filter((offer) => usableWebsiteOffer(offer, strategy));
  const groups = planGroups(offers, strategy);
  const eligible = offersForChoice(offers, ALL_ELIGIBLE, strategy);
  const selected = offersForChoice(offers, selectedId, strategy);
  const value = selected.length ? selectedId : '';
  const first = selected[0];
  const band = selected.find((offer) => offer.plan?.band)?.plan?.band;
  return <div className="my-4 rounded-xl border border-cyan-200 bg-cyan-50 p-4 text-xs" data-testid="website-offer-picker">
    <label className="block font-bold" htmlFor="website-offer">Include a published website offer (optional)</label>
    <p className="mt-1 text-[#6b554d]">Offers are copied from the official website in their published language. No discount or performance uplift is assumed.</p>
    <select id="website-offer" value={value} onChange={(event) => onSelect(event.target.value)} className="mt-3 w-full rounded-lg border border-cyan-200 bg-white p-2">
      <option value="">Keep this campaign without an offer</option>
      {groups.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
      {eligible.length > 1 && <option value={ALL_ELIGIBLE}>All eligible website offers ({eligible.length})</option>}
      {offers.map((offer) => <option key={offer.id} value={offer.id} disabled={!usableWebsiteOffer(offer, strategy)}>{offer.plan && !offer.plan.price ? `${offer.plan.group === 'Latest news' ? 'News' : offer.plan.group === 'Brands' ? 'Brand' : 'Page'}: ` : ''}{offer.title}{offer.plan?.price ? ` · ${[offer.plan.priceFrom, offer.plan.price, offer.plan.pricePer].filter(Boolean).join(' ')}` : ''}{!usableWebsiteOffer(offer, strategy) ? offer.audience === 'members' && strategy !== 'retention' && strategy !== 'welcome' ? ' · members only; excluded for this audience' : strategy === 'retention' ? ' · not a member offer; excluded for current members' : ' · refresh website research' : ''}</option>)}
    </select>
    {!offers.length && <p className="mt-2">{loading ? 'Checking official website offers…' : 'No readable published offers were found. The campaign keeps its business guidance.'}</p>}
    {offers.length > 0 && !usable.length && <p className="mt-2">The retrieved offers do not match this audience or need refreshed research. This campaign keeps its business guidance.</p>}
    {first && <div className="mt-3 space-y-2">
      {selected.map((offer) => <p key={offer.id}><span className="font-semibold">{offer.title}</span><br />{offer.text}</p>)}
      <p>Audience: {selected.some((offer) => offer.audience === 'members') ? 'Includes offers for existing members' : 'Not specified in the extracted copy'} · Retrieved {new Date(first.checkedAt).toLocaleDateString()}{band ? ` · Lowest published price band: ${band}` : ''}</p>
      <p><a href={first.landingUrl} target="_blank" rel="noreferrer" className="underline">{selected.every((offer) => offer.plan && !offer.plan.price) ? 'View official page' : 'View official offer'}</a> · <a href={first.sourceUrl} target="_blank" rel="noreferrer" className="underline">Content source</a></p>
      <label className="flex items-start gap-2"><input type="checkbox" checked={confirmed} onChange={(event) => onConfirm(event.target.checked)} />I checked the official terms, validity and eligibility for this campaign’s audience. Include {selected.length > 1 ? 'these offers' : 'this offer'} in the template.</label>
      {confirmed && <p className="font-semibold">Included in both layouts below.{selected.some((offer) => offer.plan?.price) ? ' Plan card buttons open the official plan page.' : selected.some((offer) => offer.plan) ? ' Card buttons open the official website page.' : ''} Offer link: in Responsys, map WEBSITE_OFFER to <span className="break-all">{first.landingUrl}</span>.</p>}
    </div>}
  </div>;
}
