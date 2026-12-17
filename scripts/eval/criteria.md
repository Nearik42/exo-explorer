# ExoLife Image Evaluation Criteria

Score each generated alien image 1-10 on these dimensions:

## Environment Accuracy (weight: 2x)
- Does the environment match the planet's real conditions?
- Europa: underwater, ice ceiling visible, no fire/lava, hydrothermal vents
- Titan: orange haze, methane lakes, Saturn visible, no Earth-like vegetation
- Mars: red desert, pink sky, thin atmosphere, subsurface ice
- Enceladus: underwater cavern, ice walls, geysers, small enclosed ocean
- TRAPPIST-1e: red dwarf star on horizon, tidally locked, alien coastline

## Creature Type Match (weight: 2x)
- Does the organism match the selected complexity?
  - single-cell: microscopic organism shown at macro scale
  - colony: MULTIPLE separate organisms, NOT one creature
  - multicellular: one complex animal with differentiated body parts
  - complex: intelligent-looking, tool-use posture, expressive

## Scientific Plausibility (weight: 1.5x)
- Does the creature look biologically plausible?
- No sci-fi technology, no buildings, no artificial structures
- Anatomy serves a function (feeding, sensing, locomotion)

## No Text (weight: 1x)
- Is the image free of any text, labels, writing? (10 = clean, 1 = text everywhere)

## Visual Quality (weight: 1x)
- Overall aesthetic quality, composition, lighting, detail

## Uniqueness (weight: 0.5x)
- Does it look alien/unique or too Earth-like?

## Hard Fails (instant -3 penalty each)
- Fire or lava on ice worlds (Europa, Enceladus)
- Buildings, cities, or technology visible
- Human or humanoid features (except for "complex" creatures)
- Earth animals copy-pasted into alien environment

## Locomotion Match (weight: 1.5x)
- Does the creature's body and position match the selected locomotion?
  - swimming: creature is IN water, hydrodynamic body, NOT on land
  - floating: creature HOVERS above ground or floats in water, NO ground contact, gas bladders visible
  - crawling: creature is ON the ground, multiple limbs touching surface
  - sessile: creature is ANCHORED to rock/substrate, does not move

## Hard Fails (additional)
- Floating creature touching/sitting on the ground
- Swimming creature on dry land
- Fire or heat sources on ice worlds (Europa, Enceladus, Titan)
