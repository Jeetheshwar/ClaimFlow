with open('frontend/src/pages/LandingPage.tsx', 'r') as f:
    content = f.read()

# I noticed there's an aura-pulse animation class applied to the rose aura
# Let's ensure the animation is smooth
content = content.replace("animate-aura-pulse", "animate-pulse")

with open('frontend/src/pages/LandingPage.tsx', 'w') as f:
    f.write(content)
