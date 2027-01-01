# From project root, redirect stdout to vN/candidate.txt. The files of SS-09 v2.
# PROGRESS.md and the task records change with the status, so they are left out.
require 'digest'
paths = File.readlines('tasks/SS-09/v2/candidate.txt').map{|line| line.match(/^SHA256\((.+)\)=/)[1]}
paths.concat Dir['{science,explorer,atlas}/**/*.{blood,toml,lock}']
paths.uniq.select{|f| File.file?(f)}.sort.each{|f| puts "SHA256(#{f})= #{Digest::SHA256.file(f).hexdigest}"}
