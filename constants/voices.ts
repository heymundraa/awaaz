export interface Voice {
  id: string;
  name: string;
  description: string;
  hindi?: boolean;
}

export const VOICES: Voice[] = [
  { 
    id: '21m00Tcm4TlvDq8ikWAM', 
    name: 'Rachel', 
    description: 'Warm, friendly female voice - perfect for conversational content' 
  },
  { 
    id: 'AZnzlk1XvdvUeBnXmlld', 
    name: 'Domi', 
    description: 'Strong, confident female voice - ideal for professional presentations' 
  },
  { 
    id: 'EXAVITQu4vr4xnSDxMaL', 
    name: 'Bella', 
    description: 'Soft, gentle female voice - great for storytelling and narration' 
  },
  { 
    id: 'ErXwobaYiN019PkySvjV', 
    name: 'Antoni', 
    description: 'Clear, professional male voice - excellent for business and educational content' 
  },
  { 
    id: 'MF3mGyEYCl7XYWbV9V6O', 
    name: 'Elli', 
    description: 'Energetic, youthful female voice - perfect for dynamic and engaging content' 
  },
  { 
    id: 'TxGEqnHWrfWFTfGW9XjX', 
    name: 'Josh', 
    description: 'Deep, authoritative male voice - ideal for documentaries and serious content' 
  },
  { 
    id: 'VR6AewLTigWG4xSOukaG', 
    name: 'Arnold', 
    description: 'Bold, commanding male voice - great for announcements and impactful messages' 
  },
  { 
    id: 'pNInz6obpgDQGcFmaJgB', 
    name: 'Adam', 
    description: 'Smooth, versatile male voice - suitable for a wide range of content types' 
  },
  { 
    id: 'yoZ06aMxZJJ28mfd3POQ', 
    name: 'Sam', 
    description: 'Casual, approachable male voice - perfect for friendly and relatable content' 
  },
  {
    id: '1qEiC6qsybMkmnNdVMbK',
    name: 'Monika',
    description: 'Calm and natural Hindi female voice',
    hindi: true,
  },
  {
    id: 'MF4J4IDTRo0AxOO4dpFR',
    name: 'Devi',
    description: 'Encouraging Hindi female voice',
    hindi: true,
  },
  {
    id: 'H6QPv2pQZDcGqLwDTIJQ',
    name: 'Kanika',
    description: 'Soft and smooth Hindi female voice',
    hindi: true,
  },
  {
    id: 'zgqefOY5FPQ3bB7OZTVR',
    name: 'Niraj',
    description: 'Romantic and smooth Hindi male voice',
    hindi: true,
  },
  {
    id: 'zT03pEAEi0VHKciJODfn',
    name: 'Raju',
    description: 'Clear and warm Hindi male voice',
    hindi: true,
  },
  {
    id: '3AMU7jXQuQa3oRvRqUmb',
    name: 'Viraj',
    description: 'Rich and expressive Hindi male voice',
    hindi: true,
  },
];
