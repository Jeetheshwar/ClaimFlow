with open('frontend/src/pages/LandingPage.tsx', 'r') as f:
    content = f.read()

# Update pipeline cards hover aura from blue to slate/indigo
content = content.replace("from-blue-50/0 to-indigo-50/0", "from-slate-50/0 to-indigo-50/0")
content = content.replace("group-hover:from-blue-100/50 group-hover:to-indigo-100/50", "group-hover:from-slate-100/50 group-hover:to-indigo-100/50")

with open('frontend/src/pages/LandingPage.tsx', 'w') as f:
    f.write(content)
