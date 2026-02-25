import fs from "fs"
import path from "path"

// Get all TypeScript/TSX files in src directory
function getAllFiles(dir: string, ext: string[] = [".ts", ".tsx"]): string[] {
  let results: string[] = []
  const files = fs.readdirSync(dir)

  for (const file of files) {
    const filepath = path.join(dir, file)
    const stat = fs.statSync(filepath)

    if (stat.isDirectory() && file !== "node_modules") {
      results = results.concat(getAllFiles(filepath, ext))
    } else if (ext.includes(path.extname(filepath))) {
      results.push(filepath)
    }
  }

  return results
}

// Remove "use client" and "use server" directives
function removeClientDirective(filePath: string) {
  try {
    let content = fs.readFileSync(filePath, "utf-8")
    const originalContent = content

    // Remove "use client" directive (with quotes and semicolon variations)
    content = content.replace(/^["']use client["'];?\n?/m, "")
    content = content.replace(/^["']use server["'];?\n?/m, "")

    // If content changed, write it back
    if (content !== originalContent) {
      fs.writeFileSync(filePath, content, "utf-8")
      console.log(`✓ Removed directive from ${filePath}`)
    }
  } catch (err) {
    console.error(`✗ Error processing ${filePath}:`, err)
  }
}

// Main execution
const srcDir = path.join(process.cwd(), "src")
const files = getAllFiles(srcDir)

console.log(`Found ${files.length} TypeScript files to process...`)

files.forEach((file) => removeClientDirective(file))

console.log('Done! Removed all "use client" and "use server" directives.')
