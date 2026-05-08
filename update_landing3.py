import re

with open('frontend/src/pages/LandingPage.tsx', 'r') as f:
    content = f.read()

# Update top aura to give more world-class vibe
content = content.replace("bg-indigo-400/20 blur-[160px]", "bg-indigo-300/30 blur-[140px]")
content = content.replace("bg-purple-400/20 blur-[180px]", "bg-fuchsia-300/20 blur-[150px]")
content = content.replace("bg-rose-400/20 blur-[140px]", "bg-rose-300/25 blur-[130px]")

# Ensure the aura isn't missing the "mix-blend-multiply"
# Oh, it has it. Good.

with open('frontend/src/pages/LandingPage.tsx', 'w') as f:
    f.write(content)
