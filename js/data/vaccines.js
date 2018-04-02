/**
 * Vaccine catalog for the ImmuneCheck prototype.
 * Validity periods are simplified for demonstration purposes and are not medical advice.
 */

export const VACCINES = [
    {
        id: 'tetanus',
        name: 'Tetanus',
        aliases: ['Tdap', 'Td', 'Lockjaw'],
        category: 'routine',
        validityMonths: 120,
        description: 'Protects against tetanus (lockjaw), diphtheria and pertussis depending on the formulation.',
        notes: 'A booster is recommended every 10 years for adults; simplified validity for this demo.'
    },
    {
        id: 'polio',
        name: 'Polio',
        aliases: ['IPV', 'OPV'],
        category: 'routine',
        validityMonths: null,
        description: 'Inactivated polio vaccine given as a childhood series to prevent poliomyelitis.',
        notes: 'Primary series is usually completed in childhood and is treated as lifelong in this demo.'
    },
    {
        id: 'mmr',
        name: 'Measles, Mumps, Rubella',
        aliases: ['MMR', 'Measles'],
        category: 'routine',
        validityMonths: null,
        description: 'Combined live vaccine against measles, mumps and rubella.',
        notes: 'Two doses are typically given in childhood; protection is treated as lifelong in this demo.'
    },
    {
        id: 'varicella',
        name: 'Varicella',
        aliases: ['Chickenpox', 'Varicella zoster'],
        category: 'routine',
        validityMonths: null,
        description: 'Protects against chickenpox, which is usually milder in childhood but can be severe in adults.',
        notes: 'Two doses are commonly given; documented infection or vaccination is treated as lifelong in this demo.'
    },
    {
        id: 'hepatitisA',
        name: 'Hepatitis A',
        aliases: ['Hep A', 'HAV'],
        category: 'routine',
        validityMonths: 240,
        description: 'Protects against hepatitis A, a liver infection often spread through contaminated food and water.',
        notes: 'Given as a two-dose series; protection is simplified to 20 years for this demo.'
    },
    {
        id: 'hepatitisB',
        name: 'Hepatitis B',
        aliases: ['Hep B', 'HBV'],
        category: 'routine',
        validityMonths: null,
        description: 'Protects against hepatitis B, a liver infection spread through blood and bodily fluids.',
        notes: 'Usually a three-dose series in infancy or adolescence; treated as lifelong in this demo.'
    },
    {
        id: 'hpv',
        name: 'HPV',
        aliases: ['Human Papillomavirus', 'Gardasil', 'Cervarix'],
        category: 'routine',
        validityMonths: null,
        description: 'Protects against human papillomavirus types linked to cervical and other cancers.',
        notes: 'Offered in adolescence; completion of the series is treated as lifelong protection in this demo.'
    },
    {
        id: 'meningococcal',
        name: 'Meningococcal',
        aliases: ['Meningitis', 'MenACWY', 'MenB'],
        category: 'routine',
        validityMonths: 60,
        description: 'Protects against meningococcal disease, including meningitis and bloodstream infections.',
        notes: 'Booster every 5 years; required for some group settings and pilgrimages. Simplified for this demo.'
    },
    {
        id: 'pneumococcal',
        name: 'Pneumococcal',
        aliases: ['Pneumonia', 'PPSV23', 'PCV13'],
        category: 'routine',
        validityMonths: null,
        description: 'Protects against pneumococcal infections such as pneumonia, meningitis and ear infections.',
        notes: 'Recommended for infants, older adults and people with certain chronic conditions.'
    },
    {
        id: 'influenza',
        name: 'Influenza',
        aliases: ['Flu', 'Flu shot'],
        category: 'routine',
        validityMonths: 12,
        description: 'Seasonal vaccine that protects against the influenza viruses expected each season.',
        notes: 'Recommended yearly for everyone 6 months and older; validity is simplified to 12 months in this demo.'
    },
    {
        id: 'rotavirus',
        name: 'Rotavirus',
        aliases: ['RV', 'Rotarix', 'RotaTeq'],
        category: 'routine',
        validityMonths: null,
        description: 'Oral vaccine that protects infants against rotavirus, a common cause of severe diarrhea.',
        notes: 'Given in the first months of life; treated as lifelong in this demo.'
    },
    {
        id: 'hib',
        name: 'Haemophilus influenzae type b',
        aliases: ['Hib', 'Hib vaccine'],
        category: 'routine',
        validityMonths: null,
        description: 'Protects against Hib bacteria that can cause meningitis and pneumonia in young children.',
        notes: 'Part of the routine infant series; treated as lifelong in this demo.'
    },
    {
        id: 'shingles',
        name: 'Shingles',
        aliases: ['Herpes Zoster', 'Shingrix', 'Zoster'],
        category: 'routine',
        validityMonths: 60,
        description: 'Protects against shingles and post-herpetic neuralgia in adults.',
        notes: 'Recommended from age 50 as a two-dose series; validity is simplified to 5 years in this demo.'
    },
    {
        id: 'typhoid',
        name: 'Typhoid',
        aliases: ['Typhoid fever', 'Vi polysaccharide'],
        category: 'travel',
        validityMonths: 36,
        description: 'Protects against typhoid fever, a bacterial infection spread through contaminated food and water.',
        notes: 'Recommended for travel to risk areas; the injectable vaccine is simplified to 3 years of protection.'
    },
    {
        id: 'yellowFever',
        name: 'Yellow Fever',
        aliases: ['Yellow fever', 'YF', 'Stamaril'],
        category: 'travel',
        validityMonths: null,
        description: 'Protects against yellow fever, a mosquito-borne infection found in tropical parts of Africa and South America.',
        notes: 'Required for entry to some countries; a single dose is treated as lifelong in this demo.'
    },
    {
        id: 'rabies',
        name: 'Rabies',
        aliases: ['Rabies vaccine'],
        category: 'travel',
        validityMonths: 36,
        description: 'Pre-exposure protection against rabies for travellers who may come into contact with animals.',
        notes: 'Recommended for long trips or outdoor work; any animal bite still needs urgent medical care.'
    },
    {
        id: 'japaneseEncephalitis',
        name: 'Japanese Encephalitis',
        aliases: ['JE', 'Japanese B encephalitis'],
        category: 'travel',
        validityMonths: 24,
        description: 'Protects against Japanese encephalitis, a mosquito-borne virus found in parts of Asia.',
        notes: 'Recommended for longer stays or rural travel; simplified to 2 years of protection in this demo.'
    },
    {
        id: 'cholera',
        name: 'Cholera',
        aliases: ['Cholera vaccine', 'Dukoral'],
        category: 'travel',
        validityMonths: 24,
        description: 'Oral vaccine that reduces the risk of cholera in areas with limited safe water and sanitation.',
        notes: 'Considered for humanitarian, aid and outbreak-response travel; simplified to 2 years in this demo.'
    },
    {
        id: 'tickEncephalitis',
        name: 'Tick-borne Encephalitis',
        aliases: ['TBE', 'Tick encephalitis', 'FSME'],
        category: 'travel',
        validityMonths: 36,
        description: 'Protects against tick-borne encephalitis, a viral infection spread by ticks in parts of Europe and Asia.',
        notes: 'Recommended for outdoor activities in forested risk areas; simplified to 3 years in this demo.'
    }
];

export function getVaccine(id) {
    return VACCINES.find((vaccine) => vaccine.id === id);
}
