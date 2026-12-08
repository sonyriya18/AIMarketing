import { describe, expect, it } from 'vitest';
import { businessPlaybooks, PROFILE_FACT_ID } from '../../server/modules/insights/business-strategies';

describe('website-informed strategies for other accounts', () => {
  const report = [{ id: 'r1', section: 'attention', text: 'Click rate fell to 1.2% (previous 2.0%)' }, { id: 'r2', section: 'weaknesses', text: 'Unsubscribe rate rose to 0.6%' }];
  it('proposes industry strategies from the profile fact', () => {
    const plans = businessPlaybooks([...report, { id: PROFILE_FACT_ID, section: 'business', text: 'Official website profile for Harbour Insurance (read by the platform). Industry key: insurance (Insurance). Home and car insurance.' }]);
    expect(plans.map((p) => p.name)).toEqual(['Quote-to-Policy Conversion', 'Renewal Retention', 'Cross-Cover Discovery', 'New Policyholder Onboarding']);
    expect(plans[0]!.industry).toBe('Insurance');
    expect(plans[0]!.factIds).toContain(PROFILE_FACT_ID);
    expect(plans[0]!.reason).toContain('Harbour Insurance, an insurance business');
  });
  it('proposes nothing without a profile or report facts', () => {
    expect(businessPlaybooks(report)).toEqual([]);
    expect(businessPlaybooks([{ id: PROFILE_FACT_ID, section: 'business', text: 'Official website profile for X (read by the platform). Industry key: retail (Retail).' }])).toEqual([]);
  });
});
