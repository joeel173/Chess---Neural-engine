import {it} from 'vitest'
import {chunk} from '../depth'
it('paired search, shard 1',()=>chunk(1,6000),1200000)
