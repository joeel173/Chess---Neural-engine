import {spawn} from 'node:child_process'
import {resolve} from 'node:path'
const child=spawn(resolve('release/Chess/Chess.exe'),[],{stdio:'inherit'})
child.on('exit',code=>process.exitCode=code??1)
