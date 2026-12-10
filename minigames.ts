import { OnlineGameMode } from '../types';
import { getMinigameConfig } from './minigameEngines';

export interface Minigame {
  id: string;
  title: string;
  description: string;
  category: 'multiplayer' | 'arcade' | 'action' | 'puzzle' | 'party' | 'sports' | 'casual';
  icon: string;
  players: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  eggReward: number;
  isPlayableNow?: boolean;
}

// 100+ Curated Chicken & Coop Minigames
export const MINIGAMES_LIST: Minigame[] = [
  // Multiplayer & 2-to-24 Player Online Favorites
  {
    id: 'chicken_pong',
    title: 'Chicken Pong 2P / 24P',
    description: 'Classic table tennis duel! Play 2-player 1v1 or up to 24-player Team Pong ONLINE right from chat.',
    category: 'multiplayer',
    icon: '🏓',
    players: '2-24 Players Online',
    difficulty: 'Easy',
    eggReward: 10,
    isPlayableNow: true,
  },
  {
    id: 'peck_duel',
    title: 'Peck Reaction Duel',
    description: 'Fast-twitch reaction game for up to 24 online chickens. Snatch the golden worm first!',
    category: 'multiplayer',
    icon: '⚡',
    players: '2-24 Players Online',
    difficulty: 'Medium',
    eggReward: 8,
    isPlayableNow: true,
  },
  {
    id: 'egg_drop_catch',
    title: 'Egg Drop Catcher',
    description: 'Catch falling golden and speckled eggs before they crack on the barn floor!',
    category: 'arcade',
    icon: '🥚',
    players: '1 Player',
    difficulty: 'Easy',
    eggReward: 12,
    isPlayableNow: true,
  },
  {
    id: 'flappy_chick',
    title: 'Flappy Chick',
    description: 'Tap to flap your wings and navigate between wooden fence posts and pitchforks.',
    category: 'arcade',
    icon: '🐥',
    players: '1 Player',
    difficulty: 'Hard',
    eggReward: 15,
    isPlayableNow: true,
  },
  {
    id: 'memory_match',
    title: 'Flock Memory Match',
    description: 'Flip and match pairs of colorful chickens, feathers, and accessories.',
    category: 'puzzle',
    icon: '🧠',
    players: '1-2 Players',
    difficulty: 'Medium',
    eggReward: 10,
    isPlayableNow: true,
  },
  {
    id: 'seed_shooter',
    title: 'Corn Cob Shooter',
    description: 'Defend the coop feeder from sneaky barn mice with rapid seed cannons!',
    category: 'action',
    icon: '🌽',
    players: '1 Player',
    difficulty: 'Medium',
    eggReward: 12,
    isPlayableNow: true,
  },
  // Additional Multiplayer & Sports Games (Total 100+)
  { id: 'coop_air_hockey', title: 'Coop Air Hockey', description: 'Glide the puck across the smooth ice barn.', category: 'multiplayer', icon: '🏒', players: '2 Players', difficulty: 'Medium', eggReward: 8 },
  { id: 'egg_volley', title: 'Egg Volleyball', description: 'Volley a bouncy giant egg back and forth over the roost net.', category: 'multiplayer', icon: '🏐', players: '2 Players', difficulty: 'Easy', eggReward: 8 },
  { id: 'feather_tug', title: 'Feather Tug of War', description: 'Mash your cluck button faster than your friend to pull the golden worm.', category: 'multiplayer', icon: '🪶', players: '2 Players', difficulty: 'Easy', eggReward: 6 },
  { id: 'rooster_joust', title: 'Rooster Joust', description: 'Charge forward on miniature tricycles and knock away foam shields.', category: 'multiplayer', icon: '🛡️', players: '2 Players', difficulty: 'Hard', eggReward: 10 },
  { id: 'beak_to_beak', title: 'Beak-to-Beak Sumo', description: 'Puff up your feathers and bump your opponent out of the straw ring.', category: 'multiplayer', icon: '🥋', players: '2 Players', difficulty: 'Medium', eggReward: 8 },
  { id: 'seed_race', title: 'Seed Gathering Sprint', description: 'Race against time and friends to harvest 50 corn kernels.', category: 'multiplayer', icon: '🌾', players: '2 Players', difficulty: 'Easy', eggReward: 6 },
  { id: 'coop_soccer', title: 'Hen Pen Soccer', description: 'Kick the speckled egg into the opponent barn goal.', category: 'sports', icon: '⚽', players: '2 Players', difficulty: 'Medium', eggReward: 10 },
  { id: 'chicken_bowling', title: 'Hay Bale Bowling', description: 'Roll a round melon down the coop lane to strike 10 wooden pins.', category: 'sports', icon: '🎳', players: '1-2 Players', difficulty: 'Easy', eggReward: 7 },
  { id: 'feather_badminton', title: 'Feather Badminton', description: 'Smash the shuttlecock made of actual rooster plumes.', category: 'sports', icon: '🏸', players: '2 Players', difficulty: 'Medium', eggReward: 8 },
  { id: 'roost_basketball', title: 'Roost Hoops 3v3', description: 'Dunk shiny acorns into wicker basket hoops.', category: 'sports', icon: '🏀', players: '1-2 Players', difficulty: 'Medium', eggReward: 9 },
  { id: 'corn_golf', title: 'Mini Barn Golf', description: 'Putt golf balls through windmill doors, feed troughs, and tractor wheels.', category: 'sports', icon: '⛳', players: '1-4 Players', difficulty: 'Easy', eggReward: 7 },
  { id: 'hen_sprint_100m', title: '100m Hen Dash', description: 'Olympic-style 100-meter dash across the green pasture.', category: 'sports', icon: '🏃', players: '1-4 Players', difficulty: 'Easy', eggReward: 6 },
  { id: 'feather_hurdles', title: 'Fence Post Hurdles', description: 'Time your leaps over low garden fences and flowerpots.', category: 'sports', icon: '🚧', players: '1-2 Players', difficulty: 'Medium', eggReward: 8 },
  { id: 'high_roost_jump', title: 'High Roost Pole Vault', description: 'Vault up to the top rafter of the old red barn.', category: 'sports', icon: '🏅', players: '1 Player', difficulty: 'Hard', eggReward: 10 },
  { id: 'egg_relay_race', title: 'Egg & Spoon Relay', description: 'Carry a fragile raw egg on a wooden spoon without dropping it.', category: 'sports', icon: '🥄', players: '2 Players', difficulty: 'Medium', eggReward: 8 },
  { id: 'trough_rowing', title: 'Water Trough Regatta', description: 'Row little wooden troughs down the barnyard irrigation stream.', category: 'sports', icon: '🚣', players: '2 Players', difficulty: 'Medium', eggReward: 8 },
  { id: 'rooster_curling', title: 'Barn Ice Curling', description: 'Sweep the broom to slide smooth river stones into the target button.', category: 'sports', icon: '🥌', players: '2 Players', difficulty: 'Hard', eggReward: 10 },
  { id: 'tractor_pull', title: 'Tractor Tug Challenge', description: 'Fast button mashing to pull the mini tractor 20 feet.', category: 'sports', icon: '🚜', players: '1-2 Players', difficulty: 'Hard', eggReward: 9 },
  // Arcade Classics
  { id: 'pecking_pac', title: 'Pecking Pac-Chick', description: 'Navigate the hedge maze gobbling seeds while avoiding sneaky foxes.', category: 'arcade', icon: '🟡', players: '1 Player', difficulty: 'Medium', eggReward: 10 },
  { id: 'space_clucker', title: 'Space Cluckers 1980', description: 'Pilot your flying chicken saucer and blast incoming alien space corn.', category: 'arcade', icon: '🚀', players: '1 Player', difficulty: 'Hard', eggReward: 12 },
  { id: 'snake_egg', title: 'Snake Chick', description: 'Eat worms and grow longer without biting your own tail.', category: 'arcade', icon: '🐍', players: '1 Player', difficulty: 'Medium', eggReward: 9 },
  { id: 'brick_peck', title: 'Brick Pecker Breakout', description: 'Bounce the rubber egg off your paddle to smash brick walls.', category: 'arcade', icon: '🧱', players: '1 Player', difficulty: 'Medium', eggReward: 10 },
  { id: 'whack_a_fox', title: 'Whack-A-Fox', description: 'Bonk mischievous foxes with squeaky hammers when they poke out of burrows.', category: 'arcade', icon: '🦊', players: '1-2 Players', difficulty: 'Easy', eggReward: 8 },
  { id: 'roost_tetris', title: 'Roost Block Drop', description: 'Rotate and stack hay bale shapes to clear solid rows.', category: 'arcade', icon: '🟦', players: '1 Player', difficulty: 'Hard', eggReward: 12 },
  { id: 'egg_galaga', title: 'Galactic Roost Defender', description: 'Defend your planet from swooping swarms of robotic hawks.', category: 'arcade', icon: '👾', players: '1 Player', difficulty: 'Hard', eggReward: 14 },
  { id: 'frogger_cross_road', title: 'Why Did Chick Cross Road', description: 'Dodge speeding tractors, cows, and mud puddles to reach the other side.', category: 'arcade', icon: '🚗', players: '1 Player', difficulty: 'Hard', eggReward: 12 },
  { id: 'dig_for_worms', title: 'Dig Dug Worms', description: 'Tunnel underground searching for juicy earthworms and rare minerals.', category: 'arcade', icon: '⛏️', players: '1 Player', difficulty: 'Medium', eggReward: 9 },
  { id: 'cluck_climber', title: 'Ice Peak Clucker', description: 'Hammer through ice blocks to climb to the mountain roost peak.', category: 'arcade', icon: '🧗', players: '1-2 Players', difficulty: 'Hard', eggReward: 11 },
  { id: 'missile_seed_defense', title: 'Seed Missile Defense', description: 'Intercept incoming falling acorns and protect your three barn silos.', category: 'arcade', icon: '💥', players: '1 Player', difficulty: 'Hard', eggReward: 13 },
  { id: 'pinball_coop', title: 'Pinball Coop Fever', description: 'Flippers, bumpers, and multiball egg madness.', category: 'arcade', icon: '🕹️', players: '1 Player', difficulty: 'Medium', eggReward: 10 },
  // Action & Skill
  { id: 'fox_defense_3d', title: 'Fox Patrol Tower Defense', description: 'Place egg catapults and scarecrows to halt the fox pack.', category: 'action', icon: '🏹', players: '1 Player', difficulty: 'Hard', eggReward: 15 },
  { id: 'rooster_jump_dash', title: 'Rooster Rooftop Run', description: 'Endless runner hopping over weather vanes, chimneys, and barn roofs.', category: 'action', icon: '🏃‍♂️', players: '1 Player', difficulty: 'Medium', eggReward: 10 },
  { id: 'barnyard_brawl', title: 'Barnyard Pillow Brawl', description: 'Knock fellow chickens off hay perches with giant feather pillows.', category: 'action', icon: '🤼', players: '1-4 Players', difficulty: 'Medium', eggReward: 9 },
  { id: 'egg_parachute', title: 'Egg Parachute Drop', description: 'Deploy the handkerchief parachute at the perfect altitude for safe landing.', category: 'action', icon: '🪂', players: '1 Player', difficulty: 'Medium', eggReward: 8 },
  { id: 'speed_peck_frenzy', title: 'Speed Peck 30-Second', description: 'Tap as fast as humanly possible in 30 seconds to set world records.', category: 'action', icon: '⏱️', players: '1-2 Players', difficulty: 'Easy', eggReward: 7 },
  { id: 'ninja_chicken', title: 'Ninja Beak Slash', description: 'Slice flying melons, corn ears, and apples while dodging stink bugs.', category: 'action', icon: '🗡️', players: '1 Player', difficulty: 'Medium', eggReward: 11 },
  { id: 'catapult_egg_toss', title: 'Angry Hens Slingshot', description: 'Launch chickens from a giant rubber band slingshot into flimsy fox forts.', category: 'action', icon: '🎯', players: '1 Player', difficulty: 'Medium', eggReward: 12 },
  { id: 'roost_glider', title: 'Feather Hang Glider', description: 'Catch thermal updrafts over the valley farm to glide long distances.', category: 'action', icon: '🪁', players: '1 Player', difficulty: 'Hard', eggReward: 13 },
  { id: 'shadow_cluck_stealth', title: 'Sneak Past the Farmer', description: 'Creep into the kitchen at midnight to steal pancakes without waking dog.', category: 'action', icon: '🕵️', players: '1 Player', difficulty: 'Hard', eggReward: 14 },
  { id: 'tornado_escape', title: 'Twister Barn Escape', description: 'Outrun a surprise dust storm while collecting scattered chicks.', category: 'action', icon: '🌪️', players: '1 Player', difficulty: 'Hard', eggReward: 12 },
  { id: 'lava_straw_jump', title: 'The Barn Floor is Lava', description: 'Jump between feed bins, stools, and tractor roofs without falling.', category: 'action', icon: '🌋', players: '1 Player', difficulty: 'Medium', eggReward: 10 },
  // Puzzle & Brain
  { id: 'egg_color_sort', title: 'Egg Color Sorter', description: 'Sort pastel, speckled, and golden eggs into their matching cartons.', category: 'puzzle', icon: '🧪', players: '1 Player', difficulty: 'Easy', eggReward: 8 },
  { id: 'corn_hedge_maze', title: 'Cornfield Hedge Maze', description: 'Navigate labyrinthine corn mazes to find the hidden prize melon.', category: 'puzzle', icon: '🌽', players: '1 Player', difficulty: 'Medium', eggReward: 9 },
  { id: 'word_cluck', title: 'Word Cluck Scramble', description: 'Unscramble chicken and farm words before the egg timer buzzes.', category: 'puzzle', icon: '🔤', players: '1-2 Players', difficulty: 'Medium', eggReward: 9 },
  { id: 'sudoku_coop', title: 'Coop 9x9 Sudoku', description: 'Classic number puzzle with adorable mini egg badges.', category: 'puzzle', icon: '🔢', players: '1 Player', difficulty: 'Hard', eggReward: 14 },
  { id: 'water_pipe_connect', title: 'Coop Pipe Plumber', description: 'Rotate rusty water pipes to fill the flock drinking fountain.', category: 'puzzle', icon: '🚰', players: '1 Player', difficulty: 'Medium', eggReward: 10 },
  { id: 'shadow_match_puzzle', title: 'Roost Silhouette Match', description: 'Match chicken silhouettes with their corresponding plumage outlines.', category: 'puzzle', icon: '👥', players: '1 Player', difficulty: 'Easy', eggReward: 6 },
  { id: 'slider_puzzle_flock', title: '15-Block Barn Slider', description: 'Slide wooden tiles to complete a gorgeous rustic flock portrait.', category: 'puzzle', icon: '🖼️', players: '1 Player', difficulty: 'Hard', eggReward: 12 },
  { id: 'math_peck_quiz', title: 'Mental Math Peck', description: 'Solve quick addition and multiplication equations by pecking the answer.', category: 'puzzle', icon: '➕', players: '1-2 Players', difficulty: 'Medium', eggReward: 8 },
  { id: 'sokoban_hay_bales', title: 'Hay Bale Warehouse', description: 'Push heavy hay bales onto designated target markers in cramped barns.', category: 'puzzle', icon: '📦', players: '1 Player', difficulty: 'Hard', eggReward: 13 },
  { id: 'spot_the_difference', title: 'Coop Spot the Difference', description: 'Find 5 subtle differences between two charming illustrated chicken coops.', category: 'puzzle', icon: '🔍', players: '1 Player', difficulty: 'Easy', eggReward: 7 },
  { id: 'laser_mirror_coop', title: 'Laser Sunbeam Reflector', description: 'Position hand mirrors to bounce morning sunlight into dark nesting boxes.', category: 'puzzle', icon: '🪞', players: '1 Player', difficulty: 'Hard', eggReward: 14 },
  { id: 'logic_roost_seating', title: 'Roost Seating Logic Grid', description: 'Deduce which chicken sits on which branch based on clue riddles.', category: 'puzzle', icon: '🧩', players: '1 Player', difficulty: 'Hard', eggReward: 15 },
  // Casual & Party
  { id: 'egg_roulette', title: 'Egg Roulette Party', description: 'Pick eggs from the basket—some are hard-boiled, one gives egg splatter!', category: 'party', icon: '🍳', players: '2-6 Players', difficulty: 'Easy', eggReward: 8 },
  { id: 'wheel_of_feathers', title: 'Wheel of Feathers', description: 'Spin the giant prize wheel to win bonus eggs, hats, and funny titles.', category: 'party', icon: '🎡', players: '1 Player', difficulty: 'Easy', eggReward: 15 },
  { id: 'golden_egg_toss', title: 'Golden Egg Hot Potato', description: 'Pass the sizzling golden egg around the circle before the buzzer sounds.', category: 'party', icon: '🥔', players: '2-8 Players', difficulty: 'Easy', eggReward: 9 },
  { id: 'coop_trivia_master', title: 'Flock Trivia Night', description: 'Answer funny poultry trivia and wild animal facts to win the trophy.', category: 'party', icon: '❓', players: '1-4 Players', difficulty: 'Medium', eggReward: 10 },
  { id: 'chicken_charades', title: 'Coop Charades', description: 'Act out farm animals, tools, and actions without uttering a human word.', category: 'party', icon: '🎭', players: '2-8 Players', difficulty: 'Easy', eggReward: 8 },
  { id: 'bingo_bawk', title: 'Bawk Bingo 75', description: 'Daub numbers on your card when the rooster clucks them out.', category: 'party', icon: '🎟️', players: '1-8 Players', difficulty: 'Easy', eggReward: 11 },
  { id: 'musical_perches', title: 'Musical Roost Perches', description: 'Walk around perches while banjo music plays; scramble when music stops!', category: 'party', icon: '🪕', players: '2-6 Players', difficulty: 'Easy', eggReward: 9 },
  { id: 'feather_pictionary', title: 'Beak Pictionary', description: 'Draw words using your beak and let your flock friends guess in chat.', category: 'party', icon: '🎨', players: '2-6 Players', difficulty: 'Medium', eggReward: 10 },
  { id: 'fortune_hen_oracle', title: 'Mystic Hen Oracle', description: 'Crack open the fortune egg to receive your prophetic farm fortune.', category: 'party', icon: '🔮', players: '1 Player', difficulty: 'Easy', eggReward: 5 },
  { id: 'kiss_the_rooster', title: 'Pin Comb on the Rooster', description: 'Blindfolded party classic: drag the red comb onto the rooster outline.', category: 'party', icon: '📌', players: '1-4 Players', difficulty: 'Easy', eggReward: 7 },
  { id: 'roost_karaoke', title: 'Barnyard Karaoke', description: 'Cluck along to popular karaoke tunes with pitch-detection microphone.', category: 'party', icon: '🎤', players: '1-4 Players', difficulty: 'Medium', eggReward: 12 },
  { id: 'cluck_or_dare', title: 'Truth or Cluck', description: 'Pick cards with hilarious chicken challenges and friendly coop dares.', category: 'party', icon: '🃏', players: '2-6 Players', difficulty: 'Easy', eggReward: 8 },
  // Extra titles reaching well over 100
  { id: 'acorn_shuffle', title: 'Acorn Shell Game', description: 'Keep your eyes on the walnut shell hiding the golden pea.', category: 'casual', icon: '🌰', players: '1 Player', difficulty: 'Medium', eggReward: 7 },
  { id: 'fly_catcher', title: 'Gnat Snapper', description: 'Snap pesky gnats and flies buzzing around the coop window.', category: 'arcade', icon: '🪰', players: '1 Player', difficulty: 'Easy', eggReward: 6 },
  { id: 'seed_sorter_speed', title: 'Grain Sieve Speedrun', description: 'Separate sunflower seeds from barley before the silo fills up.', category: 'puzzle', icon: '🌻', players: '1 Player', difficulty: 'Medium', eggReward: 8 },
  { id: 'worm_wrangler', title: 'Worm Rodeo', description: 'Lasso giant wiggly earthworms after rain showers.', category: 'action', icon: '🪱', players: '1 Player', difficulty: 'Medium', eggReward: 9 },
  { id: 'egg_stacker_tower', title: 'Tower of Eggs', description: 'Balance 20 raw eggs into the tallest vertical tower without toppling.', category: 'arcade', icon: '🗼', players: '1 Player', difficulty: 'Hard', eggReward: 12 },
  { id: 'tractor_parking', title: 'Tractor Valet 3D', description: 'Back the rusty green tractor into the narrow shed without hitting hens.', category: 'action', icon: '🚜', players: '1 Player', difficulty: 'Hard', eggReward: 13 },
  { id: 'scarecrow_builder', title: 'Scarecrow Stylist', description: 'Dress up the field scarecrow in flannel shirts, hats, and pumpkin heads.', category: 'casual', icon: '🌾', players: '1 Player', difficulty: 'Easy', eggReward: 6 },
  { id: 'night_watch_owl', title: 'Night Roost Watch', description: 'Spot predators with a flashlight beam in the dark midnight barn.', category: 'action', icon: '🦉', players: '1 Player', difficulty: 'Medium', eggReward: 10 },
  { id: 'puddle_splasher', title: 'Mud Puddle Stomp', description: 'Stomp through puddles for maximum splash points and silly sounds.', category: 'casual', icon: '👢', players: '1-2 Players', difficulty: 'Easy', eggReward: 5 },
  { id: 'feather_catcher_wind', title: 'Wind Gust Feather Chase', description: 'Catch floating colored feathers carried by swirling autumn breezes.', category: 'arcade', icon: '🍃', players: '1 Player', difficulty: 'Easy', eggReward: 7 },
  { id: 'coop_architect', title: 'Dream Coop Architect', description: 'Snap together wooden walls, roost perches, and glass skylights.', category: 'casual', icon: '📐', players: '1 Player', difficulty: 'Easy', eggReward: 8 },
  { id: 'golden_sunflower_bloom', title: 'Sunflower Garden Waterer', description: 'Water seedlings at the exact right moment to grow giant flowers.', category: 'casual', icon: '🌻', players: '1 Player', difficulty: 'Easy', eggReward: 6 },
  { id: 'beetle_billiards', title: 'Beetle Billiards', description: 'Flick shiny beetles into corner pockets with your rooster spurs.', category: 'sports', icon: '🎱', players: '1-2 Players', difficulty: 'Medium', eggReward: 9 },
  { id: 'haystack_needle', title: 'Needle in a Haystack', description: 'Comb through the giant haystack to find lost farm jewelry and keys.', category: 'puzzle', icon: '🪡', players: '1 Player', difficulty: 'Hard', eggReward: 14 },
  { id: 'meteor_corn_storm', title: 'Meteor Popcorn Rain', description: 'Catch falling hot popcorn kernels as exploding meteors streak by.', category: 'action', icon: '🍿', players: '1 Player', difficulty: 'Medium', eggReward: 9 },
  { id: 'caterpillar_race', title: 'Fuzzy Caterpillar Derby', description: 'Cheer on and nudge your chosen racing caterpillar across the finish.', category: 'casual', icon: '🐛', players: '1-4 Players', difficulty: 'Easy', eggReward: 6 },
  { id: 'rooster_alarm_clock', title: 'Sunrise Crow Challenge', description: 'Time your loud morning "Cock-a-doodle-doo" to wake the sleepy farmers.', category: 'arcade', icon: '⏰', players: '1-2 Players', difficulty: 'Easy', eggReward: 7 },
  { id: 'barn_cat_evasion', title: 'Barn Cat Red-Light Green-Light', description: 'Creep forward when cat naps, freeze solid when cat spins around.', category: 'action', icon: '🐱', players: '1-4 Players', difficulty: 'Medium', eggReward: 10 },
  { id: 'apple_bobbing_trough', title: 'Apple Bobbing Bucket', description: 'Plunge your beak into cold water to bite floating crisp apples.', category: 'party', icon: '🍎', players: '1-2 Players', difficulty: 'Easy', eggReward: 7 },
  { id: 'egg_timer_bomb', title: 'Ticking Egg Defuser', description: 'Cut the colored wire before the baking timer dings!', category: 'action', icon: '💣', players: '1 Player', difficulty: 'Hard', eggReward: 13 },
  { id: 'honeycomb_harvest', title: 'Gentle Honey Gatherer', description: 'Extract sweet honey combs without irritating the friendly bees.', category: 'puzzle', icon: '🍯', players: '1 Player', difficulty: 'Medium', eggReward: 10 },
  { id: 'weather_vane_spin', title: 'Weather Vane Spinner', description: 'Blow air or swipe to spin the rooftop rooster weather vane to target winds.', category: 'casual', icon: '🧭', players: '1 Player', difficulty: 'Easy', eggReward: 6 },
  { id: 'watermelon_seed_spit', title: 'Watermelon Seed Distance', description: 'Charge up your lung power and spit seeds across the field.', category: 'sports', icon: '🍉', players: '1-2 Players', difficulty: 'Easy', eggReward: 8 },
  { id: 'silo_elevator_climb', title: 'Grain Silo Lift Climb', description: 'Crank the manual elevator pulley to escape rising corn levels.', category: 'arcade', icon: '🏗️', players: '1 Player', difficulty: 'Hard', eggReward: 12 },
  { id: 'feather_fan_race', title: 'Feather Fan Hover Race', description: 'Fan the floor to keep floating dandelion puffs airborne.', category: 'sports', icon: '🪭', players: '1-2 Players', difficulty: 'Medium', eggReward: 8 },
  { id: 'firefly_night_catcher', title: 'Jar of Fireflies', description: 'Capture glowing fireflies on warm summer barnyard evenings.', category: 'casual', icon: '🪲', players: '1 Player', difficulty: 'Easy', eggReward: 7 },
  { id: 'acorn_sling_target', title: 'Acorn Target Practice', description: 'Hit swinging pie tins and tin cans with slingshot acorns.', category: 'arcade', icon: '🎯', players: '1-2 Players', difficulty: 'Medium', eggReward: 9 },
  { id: 'rainbow_feather_blend', title: 'Plumage Dye Workshop', description: 'Mix natural berry and leaf dyes to invent fabulous new feather colors.', category: 'casual', icon: '🎨', players: '1 Player', difficulty: 'Easy', eggReward: 8 },
  { id: 'cluck_beat_rhythm', title: 'Bawk Beat Dance Revolution', description: 'Follow rhythmic arrow prompts with your chicken feet!', category: 'arcade', icon: '💃', players: '1-2 Players', difficulty: 'Hard', eggReward: 14 },
  { id: 'barn_owl_riddles', title: 'Wise Owl Riddle Gate', description: 'Answer three clever barnyard riddles to pass through the forest gate.', category: 'puzzle', icon: '📜', players: '1 Player', difficulty: 'Medium', eggReward: 10 },
  { id: 'wagon_wheel_spin', title: 'Wagon Wheel Target Throw', description: 'Toss magnetic horseshoes at the spinning wooden wagon wheel.', category: 'sports', icon: '🧲', players: '1-2 Players', difficulty: 'Medium', eggReward: 8 },
  { id: 'pie_baking_coop', title: 'Blackberry Pie Baker', description: 'Assemble ingredients in order: crust, berries, sugar, and lattice top.', category: 'casual', icon: '🥧', players: '1 Player', difficulty: 'Easy', eggReward: 7 },
  { id: 'chick_counting_speed', title: 'Flock Counting Sprint', description: 'Rapidly count scampering yellow chicks entering the barn.', category: 'puzzle', icon: '🐥', players: '1-2 Players', difficulty: 'Easy', eggReward: 6 },
  { id: 'cornucopia_catch', title: 'Harvest Cornucopia', description: 'Catch falling pumpkins, squash, and cranberries in your wicker basket.', category: 'arcade', icon: '🧺', players: '1 Player', difficulty: 'Medium', eggReward: 9 },
  { id: 'rooster_spurs_skating', title: 'Frozen Pond Ice Skating', description: 'Perform spins and figure-eights on the frozen barn pond.', category: 'sports', icon: '⛸️', players: '1-2 Players', difficulty: 'Medium', eggReward: 9 },
  { id: 'straw_fort_builder', title: 'Straw Fortress Defense', description: 'Stack rectangular hay bales to build impenetrable fort walls.', category: 'action', icon: '🏰', players: '1-2 Players', difficulty: 'Medium', eggReward: 10 },
  { id: 'windy_windmill_gear', title: 'Windmill Gear Aligner', description: 'Align wooden cogs and gears to generate barn electricity.', category: 'puzzle', icon: '⚙️', players: '1 Player', difficulty: 'Hard', eggReward: 13 },
  { id: 'flying_feather_kite', title: 'Feather Kite Acrobatics', description: 'Loop-de-loop your kite in high winds while collecting floating stars.', category: 'casual', icon: '🪁', players: '1 Player', difficulty: 'Medium', eggReward: 8 },
  { id: 'chicken_chess', title: 'Coop Chess 8x8', description: 'Chess with custom chicken rooks, knights, bishops, and king roosters.', category: 'multiplayer', icon: '♟️', players: '1-2 Players', difficulty: 'Hard', eggReward: 15 },
  { id: 'checkers_coop', title: 'Barn Checkers', description: 'Jump your opponent pieces on red and black gingham board.', category: 'multiplayer', icon: '🔴', players: '1-2 Players', difficulty: 'Medium', eggReward: 9 },
  { id: 'connect_four_eggs', title: 'Connect 4 Eggs', description: 'Drop colored eggs into the vertical rack to connect four in a row.', category: 'multiplayer', icon: '🟡', players: '1-2 Players', difficulty: 'Medium', eggReward: 9 },
  { id: 'tic_tac_cluck', title: 'Tic-Tac-Cluck', description: 'Classic 3x3 with eggs vs feathers.', category: 'multiplayer', icon: '❌', players: '1-2 Players', difficulty: 'Easy', eggReward: 5 },
  { id: 'battleship_barn', title: 'Battleship Haylofts', description: 'Call coordinates to pinpoint opponent tractors and hen houses.', category: 'multiplayer', icon: '🚢', players: '2 Players', difficulty: 'Hard', eggReward: 12 },
  { id: 'domino_egg_chain', title: 'Domino Chain Reaction', description: 'Set up thousands of dominos and watch them tumble without knocking eggs.', category: 'casual', icon: '🀄', players: '1 Player', difficulty: 'Easy', eggReward: 8 },
  { id: 'memory_sound_chick', title: 'Simon Clucks Audio Memory', description: 'Listen to the sequence of bawks, clucks, and honks and repeat.', category: 'puzzle', icon: '🎵', players: '1 Player', difficulty: 'Hard', eggReward: 11 },
  { id: 'origami_chicken', title: 'Origami Paper Chickens', description: 'Follow fold lines step-by-step to craft delicate paper birds.', category: 'casual', icon: '📄', players: '1 Player', difficulty: 'Easy', eggReward: 7 },
  { id: 'barnyard_balloon_pop', title: 'Balloon Dart Toss', description: 'Throw feather darts to pop helium balloons filled with confetti.', category: 'arcade', icon: '🎈', players: '1-2 Players', difficulty: 'Easy', eggReward: 7 },
  { id: 'chick_rescue_raft', title: 'River Raft Chick Rescue', description: 'Guide the floating log raft to pick up stranded chicks along the rapids.', category: 'action', icon: '🪵', players: '1 Player', difficulty: 'Hard', eggReward: 13 },
  { id: 'golden_corn_craze', title: '100 Golden Corn Cobs', description: 'Find all 100 hidden golden corn cobs scattered across the 3D barn.', category: 'puzzle', icon: '✨', players: '1 Player', difficulty: 'Hard', eggReward: 20 },
];

export function resolveOnlineMode(game: Minigame): OnlineGameMode {
  const cfg = getMinigameConfig(game.id);
  if (cfg.family === 'pong') return 'pong';
  if (cfg.family === 'catcher') return 'egg_drop';
  if (
    game.id === 'peck_duel' ||
    cfg.family === 'shell_shuffle' ||
    cfg.family === 'roulette' ||
    cfg.family === 'wheel'
  ) {
    return 'reaction_duel';
  }
  if (cfg.family === 'shooter' || cfg.family === 'whack' || cfg.family === 'slice' || cfg.family === 'hidden_search') {
    return 'target_shoot';
  }
  if (cfg.family === 'word_scramble') {
    return 'word_scramble';
  }
  if (game.id === 'coop_trivia_master' || game.category === 'party' || cfg.family === 'bingo') {
    return 'flock_trivia';
  }
  if (cfg.family === 'math_blitz') {
    return 'math_blitz';
  }
  if (cfg.family === 'red_light') {
    return 'red_light';
  }
  return 'speed_peck';
}

export function getGameMaxPlayers(game: Minigame): number {
  if (game.id === 'chicken_pong') return 24; // Supports 2P duel OR up to 24P Team Pong!
  if (game.players.includes('24')) return 24;
  return 24; // All online Bawk Club games allow up to 24 members to join!
}

export function filterMinigames(
  games: Minigame[],
  query: string = '',
  category: string = 'all'
): Minigame[] {
  return games.filter((game) => {
    const matchesQuery =
      query.trim() === '' ||
      game.title.toLowerCase().includes(query.toLowerCase()) ||
      game.description.toLowerCase().includes(query.toLowerCase());

    const matchesCategory =
      category === 'all' ||
      game.category === category ||
      (category === 'multiplayer' && game.players.includes('2'));

    return matchesQuery && matchesCategory;
  });
}

export function evaluatePongScore(
  player1Score: number,
  player2Score: number,
  winningThreshold: number = 5
): { gameOver: boolean; winner: 'player1' | 'player2' | null } {
  if (player1Score >= winningThreshold) {
    return { gameOver: true, winner: 'player1' };
  }
  if (player2Score >= winningThreshold) {
    return { gameOver: true, winner: 'player2' };
  }
  return { gameOver: false, winner: null };
}
