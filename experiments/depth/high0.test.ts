import {it} from 'vitest'
import {chunk} from '../depth'
it('paired search, shard 0',()=>chunk(0,6000),1200000)
