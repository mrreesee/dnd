const characterSchema = {
  // Temel Bilgiler
  basicInfo: {
    characterName: '',
    playerName: '',
    race: '',
    class: '',
    level: 1,
    background: '',
    alignment: '',
    experience: 0,
    inspiration: false,
    proficiencyBonus: 2
  },
  
  // Yetenek Puanları
  abilities: {
    strength: 10,
    dexterity: 10,
    constitution: 10,
    intelligence: 10,
    wisdom: 10,
    charisma: 10
  },
  
  // Can Puanları
  hitPoints: {
    max: 10,
    current: 10,
    temporary: 0,
    hitDice: '1d8'
  },
  
  // Beceriler
  skills: {
    acrobatics: { proficient: false, ability: 'dexterity' },
    animalHandling: { proficient: false, ability: 'wisdom' },
    arcana: { proficient: false, ability: 'intelligence' },
    athletics: { proficient: false, ability: 'strength' },
    deception: { proficient: false, ability: 'charisma' },
    history: { proficient: false, ability: 'intelligence' },
    insight: { proficient: false, ability: 'wisdom' },
    intimidation: { proficient: false, ability: 'charisma' },
    investigation: { proficient: false, ability: 'intelligence' },
    medicine: { proficient: false, ability: 'wisdom' },
    nature: { proficient: false, ability: 'intelligence' },
    perception: { proficient: false, ability: 'wisdom' },
    performance: { proficient: false, ability: 'charisma' },
    persuasion: { proficient: false, ability: 'charisma' },
    religion: { proficient: false, ability: 'intelligence' },
    sleightOfHand: { proficient: false, ability: 'dexterity' },
    stealth: { proficient: false, ability: 'dexterity' },
    survival: { proficient: false, ability: 'wisdom' }
  },
  
  // Zıh Sınıfı
  armorClass: 10,
  initiative: 0,
  speed: 30,
  
  // Özellikler ve Yetenekler
  features: [],
  
  // Ekipman
  equipment: [],
  
  // Büyüler
  spells: {
    spellcastingAbility: '',
    spellSaveDC: 0,
    spellAttackBonus: 0,
    slots: [0, 0, 0, 0, 0, 0, 0, 0, 0],
    spells: []
  },
  
  // Kişilik Özellikleri
  personalityTraits: '',
  ideals: '',
  bonds: '',
  flaws: '',
  
  // Notlar
  notes: '',
  
  // Görsel
  image: ''
};

export default characterSchema;
