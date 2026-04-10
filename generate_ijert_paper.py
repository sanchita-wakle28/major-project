import os
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.section import WD_SECTION, WD_ORIENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

doc = Document()

# ── CONFIG ──────────────────────────────────────────────────
media_dir = r"C:\Users\Admin\.gemini\antigravity\brain\952d65d1-b93b-4680-bb49-d1d40869d371"

# ALL 26 SCREENSHOTS grouped into the 7 Figures
figures_map = {
    1: ["media__1775585243929.png", "media__1775585320925.png"], # Dashboard
    2: ["media__1775585623599.png"], # Calendar Analytics
    3: ["media__1775585679581.png", "media__1775585698012.png", "media__1775585716156.png"], # Coursework
    4: ["media__1775585820283.png", "media__1775585891095.png", "media__1775585923364.png", "media__1775586054456.png", "media__1775586144132.png"],
    5: ["media__1775586442391.png", "media__1775586563099.png", "media__1775586592934.png", "media__1775586615078.png", "uploaded_media_1775586675096.png"],
    6: ["media__1775586308409.png", "media__1775586318576.png", "media__1775586355673.png", "media__1775586380553.png"],
    7: ["media__1775586780671.png", "media__1775586906652.png", "media__1775586965063.png", "media__1775587027403.png", "media__1775587059895.png", "media__1775587074860.png"]
}

# ── IJERT FORMAT HELPERS ───────────────────────────────────
def set_font(run, size=10, bold=False, italic=False):
    run.font.name = 'Times New Roman'
    run._element.rPr.rFonts.set(qn('w:eastAsia'), 'Times New Roman')
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic

def add_paragraph_with_style(text, size=10, bold=False, italic=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY):
    p = doc.add_paragraph()
    p.alignment = align
    p.paragraph_format.line_spacing = 1.0
    p.paragraph_format.space_after = Pt(6)
    run = p.add_run(text)
    set_font(run, size, bold, italic)
    return p

def add_section_heading(text):
    p = doc.add_paragraph()
    run = p.add_run(text.upper())
    set_font(run, size=11, bold=True)
    p.paragraph_format.space_before = Pt(12)
    p.paragraph_format.space_after = Pt(6)

def add_subsection(text):
    p = doc.add_paragraph()
    run = p.add_run(text)
    set_font(run, size=10, bold=True)
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(3)

def set_columns(column_count):
    section = doc.sections[-1]
    sectPr = section._sectPr
    cols = sectPr.xpath('./w:cols')[0]
    cols.set(qn('w:num'), str(column_count))
    cols.set(qn('w:space'), '720') # 0.5 inch space between columns

def add_real_figure(fig_num, caption, filenames):
    # Figure should span 1 column, but we will make it adaptive
    doc.add_paragraph()
    for fname in filenames:
        fpath = os.path.join(media_dir, fname)
        if os.path.exists(fpath):
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            run = p.add_run()
            # If 1 image, make it large. If more, small for column fit.
            img_width = Inches(2.8) if len(filenames) > 1 else Inches(3.2)
            run.add_picture(fpath, width=img_width)
        else:
            doc.add_paragraph(f"[ MISSING: {fname} ]").alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap_p = doc.add_paragraph()
    cap_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap_run = cap_p.add_run(f"Fig. {fig_num}: {caption}")
    set_font(cap_run, size=9, bold=True)
    doc.add_paragraph()

# ── HEADER & TITLE (SINGLE COLUMN) ──────────────────────────
# Set Page Margins for IJERT
section = doc.sections[0]
section.top_margin = Inches(1.0)
section.bottom_margin = Inches(1.0)
section.left_margin = Inches(0.75)
section.right_margin = Inches(0.75)

title_p = doc.add_paragraph()
title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
title_run = title_p.add_run("ClassroomPlus: A Gamified Web-Based Extension for Google Classroom with \nAI-Driven Revision and Productivity Analytics")
set_font(title_run, size=24, bold=True)

authors_p = doc.add_paragraph()
authors_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
auth_run = authors_p.add_run("Sanchita Wakle¹, Om Shukla², Srushti Kakade³, Shreya Chavan⁴, \nMrs. Vaishali Rane⁵, Mr. Lalchandra Gaund⁶")
set_font(auth_run, size=11)

affil_p = doc.add_paragraph()
affil_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
affil_run = affil_p.add_run("¹‚²‚³,⁴ Students, ⁵,⁶ Lecturers / Guides\nDepartment of Computer Engineering, Thakur Polytechnic, Mumbai, India")
set_font(affil_run, size=10, italic=True)

# ABSTRACT & KEYWORDS
add_section_heading("Abstract")
add_paragraph_with_style("Google Classroom has emerged as one of the most widely deployed learning management systems worldwide, yet it continues to lack several features fundamental to sustaining long-term student engagement—most notably gamification, integrated study tools, and intelligent content-based assessment. This paper presents ClassroomPlus, a full-stack web application engineered as a functional extension of the Google Classroom ecosystem. The platform leverages the Google Classroom, Drive, and Forms APIs through OAuth 2.0 to pull real-time course data, layering it with a comprehensive gamification framework comprising experience points (XP), academic leveling, 28 unique achievement badges, and competitive leaderboards. ClassroomPlus integrates the Gemini generative AI model to automatically construct course-aligned 'Master Quizzes' and 'Quick Revision Notes' using a parallelized 'Quantum Synthesis' processing engine. Additional features include a Pomodoro-style 'Verified Focus Session' timer, a task scheduler with commitment-based XP bonuses, a 'Subject IQ Breakdown' analytics engine, and peer-to-peer communication channels. The application employs a React front-end with a custom 'Shadow Woods' theme engine and a Spring Boot back-end backed by MongoDB, containerized via Docker for scalable deployment.", align=WD_ALIGN_PARAGRAPH.JUSTIFY)

add_paragraph_with_style("Keywords: Google Classroom Extension, Gamification, Generative AI, Master Quiz, Pomodoro Technique, Productivity Analytics, Spring Boot, React, MongoDB, Student Engagement", bold=True)

# ── BODY (SWITCH TO TWO COLUMNS) ────────────────────────────
new_section = doc.add_section(WD_SECTION.CONTINUOUS)
set_columns(2)

add_section_heading("1. Introduction")
add_paragraph_with_style("The global shift toward digital learning has positioned platforms like Google Classroom at the center of academic workflows. However, these platforms often operate as passive content distribution tools, failing to cultivate the behavioral engagement necessary for voluntary learning. Gamification—the application of game design elements in non-game settings—addresses this gap. ClassroomPlus was conceived as an augmentation layer rather than a replacement. The innovation lies in the 'Verified' productivity model, where learning activities are authenticated via timers and AI assessments to award meaningful progress indicators.")

add_section_heading("2. Literature Review")
add_subsection("2.1 Gamification and Rewards")
add_paragraph_with_style("Research consistently shows that gamification yields positive effects when mechanics are aligned with learning objectives. An experimental study in Google Classroom confirmed that team achievements and public ratings significantly increase student interaction [7]. ClassroomPlus builds on this by implementing a transparent 'Rules & Rewards' system that balances positive reinforcement (XP bonuses) with negative deterrents (XP penalties).")

add_section_heading("3. System Architecture")
add_subsection("3.1 'Quantum Synthesis' AI Engine")
add_paragraph_with_style("To handle large course documents without rate-limit issues, the platform uses a parallel chunking strategy. Text is extracted, split into segments, and sent concurrently to the Gemini model. The 'Quantum Synthesis' loading state in the UI obscures this technical complexity behind a premium, animated brain-icon interface.")

add_section_heading("4. Feature Description")
add_paragraph_with_style("ClassroomPlus includes a multi-metric 'Calendar Analysis' dashboard with Efficiency % and Productivity Wave charts. AI Revision uses Gemini for MCQs with pedagogical feedback. The social layer connects peers via automated Classroom rosters.")

add_section_heading("5. Implementation Screenshots")
add_real_figure(1, "Integrated Dashboard", figures_map[1])
add_real_figure(2, "Analytical Suite", figures_map[2])
add_real_figure(3, "Coursework Dashboard", figures_map[3])
add_real_figure(4, "Advanced AI Revision Engine (Steps 1-5)", figures_map[4])
add_real_figure(5, "Productivity Suite", figures_map[5])
add_real_figure(6, "Social Messaging Interface", figures_map[6])
add_real_figure(7, "Gamification Economics", figures_map[7])

add_section_heading("6. Conclusion")
add_paragraph_with_style("ClassroomPlus successfully transforms the passive Google Classroom experience into an active learning journey through gamification and AI analytics.")

# ── REFERENCES (RESTORED ALL 15) ──────────────────────────
add_section_heading("References")
refs = [
    "[1] Google for Education, 'Google Classroom,' 2026.",
    "[2] S. Deterding, et al., 'From game design elements to gamefulness,' 2011.",
    "[3] J. Hamari, et al., 'Does gamification work?,' 2014.",
    "[4] R. M. Ryan & E. L. Deci, 'Self-determination theory,' 2000.",
    "[5] M. Xia, et al., 'Generative AI transforms assessment,' 2024.",
    "[6] C. López-Fernández, et al., 'Gamification in LMS,' 2024.",
    "[7] A. N. Kylychbekovich, et al., 'Gamification of Google Classroom,' QAJ v5n4a1784, 2025.",
    "[8] J. de Bettencourt, et al., 'Understanding effort regulation,' 2023.",
    "[9] D. Weisker & J. Lee, 'AI-powered quiz generation for LMS,' 2025.",
    "[10] Google Developers, 'Google Classroom API Reference,' 2024.",
    "[11] T. Rogers, et al., 'Beyond good intentions,' 2015.",
    "[12] F. Cirillo, 'The Pomodoro Technique,' 2006.",
    "[13] Google Developers, 'Google Drive API Reference,' 2024.",
    "[14] Spring, 'Spring Boot Documentation,' 2024.",
    "[15] MongoDB, Inc., 'MongoDB Documentation,' 2024."
]

for ref in refs:
    p = doc.add_paragraph()
    set_font(p.add_run(ref), size=9)

# ── SAVE ────────────────────────────────────────────────────
out_file = "ClassroomPlus_OFFICIAL_IJERT_Format.docx"
doc.save(out_file)
print(f"Paper saved to: {out_file}")
