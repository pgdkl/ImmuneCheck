/**
 * Routine immunization schedule for the ImmuneCheck prototype.
 * Ages and doses follow a simplified Canadian-style schedule for demonstration purposes
 * and are not medical advice. Provinces and clinicians may recommend different timing.
 */

export const ROUTINE_SCHEDULE = [
    {
        id: 'birth',
        age: 'Birth',
        vaccines: ['hepatitisB'],
        notes: 'First dose of hepatitis B vaccine is offered at birth in most provinces.'
    },
    {
        id: '2-months',
        age: '2 months',
        vaccines: ['tetanus', 'polio', 'hib', 'pneumococcal', 'rotavirus'],
        notes: 'First dose of the routine infant series, covering tetanus, diphtheria and pertussis (Tdap), polio, Hib, pneumococcal disease and rotavirus.'
    },
    {
        id: '4-months',
        age: '4 months',
        vaccines: ['tetanus', 'polio', 'hib', 'pneumococcal', 'rotavirus'],
        notes: 'Second dose of the routine infant series.'
    },
    {
        id: '6-months',
        age: '6 months',
        vaccines: ['tetanus', 'polio', 'hib', 'pneumococcal'],
        notes: 'Third dose of Tdap, polio, Hib and pneumococcal vaccines; some provinces also give a third rotavirus dose depending on the product used.'
    },
    {
        id: '12-months',
        age: '12 months',
        vaccines: ['mmr', 'varicella', 'meningococcal', 'pneumococcal'],
        notes: 'First dose of MMR and varicella vaccines, plus meningococcal conjugate and pneumococcal booster doses.'
    },
    {
        id: '18-months',
        age: '18 months',
        vaccines: ['tetanus', 'polio', 'hib', 'mmr', 'varicella'],
        notes: 'Booster doses for Tdap, polio and Hib, along with the second doses of MMR and varicella vaccines.'
    }
];
