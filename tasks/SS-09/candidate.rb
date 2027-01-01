# From project root, redirect stdout to vN/candidate.txt. The SS-08 list, plus the documents and Blood sources that SS-09 audits.
# PROGRESS.md and the task records change with the status, so they are left out.
require 'digest'
paths = File.readlines('tasks/SS-08/v1/candidate.txt').map{|line| line.match(/^SHA256\((.+)\)=/)[1]}
paths.concat %w[README.md GAIA.md WEBGL.md ARCHITECTURE.md AGENTS.md ROADMAP.md DATA-LICENSES.md LICENSE EXPLORER.md workspace.blood package.lock .gitignore]
paths.concat Dir['{science,explorer,atlas}/**/*.{blood,toml,lock}']
paths.uniq.select{|f| File.file?(f)}.sort.each{|f| puts "SHA256(#{f})= #{Digest::SHA256.file(f).hexdigest}"}
