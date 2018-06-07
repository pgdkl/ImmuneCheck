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
    },
    {
        id: '4-6-years',
        age: '4-6 years',
        vaccines: ['tetanus', 'polio', 'mmr', 'varicella'],
        notes: 'Preschool booster for Tdap and polio, plus second doses of MMR and varicella if the series is not already complete.'
    },
    {
        id: '9-13-years',
        age: '9-13 years',
        vaccines: ['hpv', 'hepatitisB'],
        notes: 'HPV vaccine is offered through school-based programs; hepatitis B vaccine completes the series for those not vaccinated at birth.'
    },
    {
        id: '14-16-years',
        age: '14-16 years',
        vaccines: ['tetanus', 'meningococcal'],
        notes: 'Adolescent booster for Tdap and a meningococcal conjugate booster.'
    },
    {
        id: 'annual',
        age: 'Every year',
        vaccines: ['influenza'],
        notes: 'Annual influenza vaccination is recommended for everyone 6 months and older.'
    },
    {
        id: '65-plus',
        age: '65 years and older',
        vaccines: ['shingles', 'pneumococcal', 'influenza'],
        notes: 'Shingles vaccine (two doses), pneumococcal vaccine if not previously received, and annual influenza vaccination.'
    }
];
