import markdown
from htmldocx import HtmlToDocx
from docx import Document
import os

def convert_md_to_docx(md_path, docx_path):
    if not os.path.exists(md_path):
        print(f"Error: {md_path} does not exist.")
        return

    with open(md_path, 'r', encoding='utf-8') as f:
        md_text = f.read()
    
    html = markdown.markdown(md_text, extensions=['extra', 'sane_lists', 'tables'])
    
    document = Document()
    new_parser = HtmlToDocx()
    
    # Add content
    new_parser.add_html_to_document(html, document)
    
    document.save(docx_path)
    print(f"Successfully saved {docx_path}")

if __name__ == "__main__":
    md_file = r"C:\Users\Admin\.gemini\antigravity\brain\afc59d89-c169-4be9-ac8e-7264a2c7fd34\artifacts\research_paper.md"
    docx_file = r"C:\Users\Admin\Downloads\PROJECTMAJOR\PROJECT\ClassroomPlus_Research_Paper.docx"
    convert_md_to_docx(md_file, docx_file)
