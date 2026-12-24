export interface SeedUser {
  id: string;
  fullName: string;
  email: string;
  passwordPlain: string;
  role: "CANDIDATE" | "INTERVIEWER" | "ADMIN";
  avatarColor: string;
}

export interface SeedTestCase {
  id: string;
  inputData: string;
  expectedOut: string;
  isHidden: boolean;
  explanation?: string;
}

export interface SeedProblem {
  id: string;
  slug: string;
  title: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  topicTags: string[];
  functionName: string;
  statementMd: string;
  starterCode: Record<string, string>;
  referenceSolutionJs: string;
  testCases: SeedTestCase[];
}

export const DEMO_PASSWORD = "Password123!";

export const SEED_USERS: SeedUser[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    fullName: "Aarav Sharma",
    email: "candidate@peercode.dev",
    passwordPlain: DEMO_PASSWORD,
    role: "CANDIDATE",
    avatarColor: "#6366F1",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    fullName: "Elena Vance",
    email: "interviewer@peercode.dev",
    passwordPlain: DEMO_PASSWORD,
    role: "INTERVIEWER",
    avatarColor: "#10B981",
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    fullName: "Marcus Chen",
    email: "admin@peercode.dev",
    passwordPlain: DEMO_PASSWORD,
    role: "ADMIN",
    avatarColor: "#F59E0B",
  },
];

export const SEED_PROBLEMS: SeedProblem[] = [
  {
    id: "aaaa1111-1111-4111-8111-111111111111",
    slug: "two-sum",
    title: "Two Sum",
    difficulty: "EASY",
    topicTags: ["Arrays", "Hash Table"],
    functionName: "twoSum",
    statementMd: `### Problem Statement

Given an array of integers \`nums\` and an integer \`target\`, return **indices of the two numbers** such that they add up to \`target\`.

You may assume that each input has **exactly one solution**, and you may not use the same element twice. Return the answer in ascending order.

### Constraints
- \`2 <= nums.length <= 10^4\`
- \`-10^9 <= nums[i] <= 10^9\`
- Only one valid answer exists.

### Follow-up
Can you come up with an algorithm that is less than $O(n^2)$ time complexity?`,
    starterCode: {
      javascript: `/**
 * @param {number[]} nums
 * @param {number} target
 * @return {number[]}
 */
function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (seen.has(complement)) {
      return [seen.get(complement), i];
    }
    seen.set(nums[i], i);
  }
  return [];
}`,
      python: `def twoSum(nums: list[int], target: int) -> list[int]:
    seen = {}
    for i, num in enumerate(nums):
        comp = target - num
        if comp in seen:
            return [seen[comp], i]
        seen[num] = i
    return []`,
      java: `import java.util.*;

class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int comp = target - nums[i];
            if (seen.containsKey(comp)) {
                return new int[] { seen.get(comp), i };
            }
            seen.put(nums[i], i);
        }
        return new int[] {};
    }
}`,
      cpp: `#include <vector>
#include <unordered_map>
using namespace std;

class Solution {
public:
    vector<int> twoSum(vector<int>& nums, int target) {
        unordered_map<int, int> seen;
        for (int i = 0; i < (int)nums.size(); i++) {
            int comp = target - nums[i];
            if (seen.count(comp)) return {seen[comp], i};
            seen[nums[i]] = i;
        }
        return {};
    }
};`,
    },
    referenceSolutionJs: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const comp = target - nums[i];
    if (seen.has(comp)) return [seen.get(comp), i];
    seen.set(nums[i], i);
  }
  return [];
}`,
    testCases: [
      {
        id: "tc-twosum-1",
        inputData: '{"nums":[2,7,11,15],"target":9}',
        expectedOut: "[0,1]",
        isHidden: false,
        explanation: "nums[0] + nums[1] == 9, so return [0, 1].",
      },
      {
        id: "tc-twosum-2",
        inputData: '{"nums":[3,2,4],"target":6}',
        expectedOut: "[1,2]",
        isHidden: false,
        explanation: "nums[1] + nums[2] == 6.",
      },
      {
        id: "tc-twosum-3",
        inputData: '{"nums":[3,3],"target":6}',
        expectedOut: "[0,1]",
        isHidden: true,
      },
      {
        id: "tc-twosum-4",
        inputData: '{"nums":[-3,4,3,90],"target":0}',
        expectedOut: "[0,2]",
        isHidden: true,
      },
    ],
  },
  {
    id: "aaaa2222-2222-4222-8222-222222222222",
    slug: "valid-parentheses",
    title: "Valid Parentheses",
    difficulty: "EASY",
    topicTags: ["Arrays", "Stack"],
    functionName: "isValid",
    statementMd: `### Problem Statement

Given a string \`s\` containing just the characters \`'('\`, \`')'\`, \`'{'\`, \`'}'\`, \`'['\` and \`']'\`, determine if the input string is valid.

An input string is valid if:
1. Open brackets must be closed by the same type of brackets.
2. Open brackets must be closed in the correct order.
3. Every close bracket has a corresponding open bracket of the same type.

### Constraints
- \`1 <= s.length <= 10^4\`
- \`s\` consists of parentheses only \`'()[]{}'\`.`,
    starterCode: {
      javascript: `/**
 * @param {string} s
 * @return {boolean}
 */
function isValid(s) {
  const stack = [];
  const pairs = { ')': '(', '}': '{', ']': '[' };
  for (const ch of s) {
    if (ch === '(' || ch === '{' || ch === '[') {
      stack.push(ch);
    } else if (stack.pop() !== pairs[ch]) {
      return false;
    }
  }
  return stack.length === 0;
}`,
      python: `def isValid(s: str) -> bool:
    stack = []
    pairs = {')': '(', '}': '{', ']': '['}
    for ch in s:
        if ch in '({[':
            stack.append(ch)
        elif not stack or stack.pop() != pairs.get(ch):
            return False
    return len(stack) == 0`,
      java: `import java.util.*;

class Solution {
    public boolean isValid(String s) {
        Deque<Character> stack = new ArrayDeque<>();
        for (char c : s.toCharArray()) {
            if (c == '(') stack.push(')');
            else if (c == '{') stack.push('}');
            else if (c == '[') stack.push(']');
            else if (stack.isEmpty() || stack.pop() != c) return false;
        }
        return stack.isEmpty();
    }
}`,
      cpp: `#include <stack>
#include <string>
using namespace std;

class Solution {
public:
    bool isValid(string s) {
        stack<char> st;
        for (char c : s) {
            if (c == '(' || c == '{' || c == '[') st.push(c);
            else {
                if (st.empty()) return false;
                char top = st.top(); st.pop();
                if ((c == ')' && top != '(') || (c == '}' && top != '{') || (c == ']' && top != '[')) return false;
            }
        }
        return st.empty();
    }
};`,
    },
    referenceSolutionJs: `function isValid(s) {
  const stack = [];
  const pairs = { ')': '(', '}': '{', ']': '[' };
  for (const ch of s) {
    if (ch === '(' || ch === '{' || ch === '[') stack.push(ch);
    else if (stack.pop() !== pairs[ch]) return false;
  }
  return stack.length === 0;
}`,
    testCases: [
      {
        id: "tc-vp-1",
        inputData: '{"s":"()[]{}"}',
        expectedOut: "true",
        isHidden: false,
        explanation: "All brackets open and close in matching order.",
      },
      {
        id: "tc-vp-2",
        inputData: '{"s":"(]"}',
        expectedOut: "false",
        isHidden: false,
        explanation: "Mismatched bracket types.",
      },
      {
        id: "tc-vp-3",
        inputData: '{"s":"({[]})"}',
        expectedOut: "true",
        isHidden: true,
      },
      {
        id: "tc-vp-4",
        inputData: '{"s":"((("}',
        expectedOut: "false",
        isHidden: true,
      },
    ],
  },
  {
    id: "aaaa3333-3333-4333-8333-333333333333",
    slug: "lru-cache",
    title: "LRU Cache",
    difficulty: "MEDIUM",
    topicTags: ["Hash Table", "Linked List", "Design"],
    functionName: "simulateLRU",
    statementMd: `### Problem Statement

Design a data structure that follows the constraints of a **Least Recently Used (LRU) cache**.

Implement the \`LRUCache\` class:
- \`LRUCache(int capacity)\` Initialize the LRU cache with positive size \`capacity\`.
- \`int get(int key)\` Return the value of the \`key\` if it exists, otherwise return \`-1\`.
- \`void put(int key, int value)\` Update the value of the \`key\` if it exists. Otherwise, add the \`key-value\` pair to the cache. If the number of keys exceeds \`capacity\`, evict the least recently used key.

The functions \`get\` and \`put\` must each run in **$O(1)$ average time complexity**.

### Execution Harness Note
Your code includes \`simulateLRU(operations, args)\` which executes the sequence of \`LRUCache\`, \`put\`, and \`get\` calls and returns an array of outputs.`,
    starterCode: {
      javascript: `class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.map = new Map();
  }

  get(key) {
    if (!this.map.has(key)) return -1;
    const val = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }

  put(key, value) {
    if (this.map.has(key)) {
      this.map.delete(key);
    } else if (this.map.size >= this.capacity) {
      const oldestKey = this.map.keys().next().value;
      this.map.delete(oldestKey);
    }
    this.map.set(key, value);
  }
}

function simulateLRU(operations, args) {
  let cache = null;
  const out = [];
  for (let i = 0; i < operations.length; i++) {
    const op = operations[i];
    if (op === "LRUCache") {
      cache = new LRUCache(args[i][0]);
      out.push(null);
    } else if (op === "put") {
      cache.put(args[i][0], args[i][1]);
      out.push(null);
    } else if (op === "get") {
      out.push(cache.get(args[i][0]));
    }
  }
  return out;
}`,
      python: `from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity: int):
        self.cap = capacity
        self.cache = OrderedDict()

    def get(self, key: int) -> int:
        if key not in self.cache:
            return -1
        self.cache.move_to_end(key)
        return self.cache[key]

    def put(self, key: int, value: int) -> None:
        if key in self.cache:
            self.cache.move_to_end(key)
        self.cache[key] = value
        if len(self.cache) > self.cap:
            self.cache.popitem(last=False)`,
      java: `import java.util.*;

class LRUCache extends LinkedHashMap<Integer, Integer> {
    private final int capacity;
    public LRUCache(int capacity) {
        super(capacity, 0.75f, true);
        this.capacity = capacity;
    }
    public int get(int key) {
        return super.getOrDefault(key, -1);
    }
    public void put(int key, int value) {
        super.put(key, value);
    }
    @Override
    protected boolean removeEldestEntry(Map.Entry<Integer, Integer> eldest) {
        return size() > capacity;
    }
}`,
      cpp: `#include <list>
#include <unordered_map>
using namespace std;

class LRUCache {
    int cap;
    list<pair<int, int>> dll;
    unordered_map<int, list<pair<int, int>>::iterator> mp;
public:
    LRUCache(int capacity) : cap(capacity) {}
    int get(int key) {
        if (!mp.count(key)) return -1;
        dll.splice(dll.begin(), dll, mp[key]);
        return mp[key]->second;
    }
    void put(int key, int value) {
        if (mp.count(key)) {
            mp[key]->second = value;
            dll.splice(dll.begin(), dll, mp[key]);
            return;
        }
        if ((int)dll.size() == cap) {
            mp.erase(dll.back().first);
            dll.pop_back();
        }
        dll.emplace_front(key, value);
        mp[key] = dll.begin();
    }
};`,
    },
    referenceSolutionJs: `class LRUCache {
  constructor(capacity) { this.capacity = capacity; this.map = new Map(); }
  get(key) { if (!this.map.has(key)) return -1; const v = this.map.get(key); this.map.delete(key); this.map.set(key, v); return v; }
  put(key, value) { if (this.map.has(key)) this.map.delete(key); else if (this.map.size >= this.capacity) this.map.delete(this.map.keys().next().value); this.map.set(key, value); }
}
function simulateLRU(operations, args) {
  let cache = null; const out = [];
  for (let i = 0; i < operations.length; i++) {
    if (operations[i] === "LRUCache") { cache = new LRUCache(args[i][0]); out.push(null); }
    else if (operations[i] === "put") { cache.put(args[i][0], args[i][1]); out.push(null); }
    else { out.push(cache.get(args[i][0])); }
  }
  return out;
}`,
    testCases: [
      {
        id: "tc-lru-1",
        inputData: '{"operations":["LRUCache","put","put","get","put","get","put","get","get","get"],"args":[[2],[1,1],[2,2],[1],[3,3],[2],[4,4],[1],[3],[4]]}',
        expectedOut: "[null,null,null,1,null,-1,null,-1,3,4]",
        isHidden: false,
        explanation: "Key 2 is evicted after put(3,3) because key 1 was accessed more recently.",
      },
      {
        id: "tc-lru-2",
        inputData: '{"operations":["LRUCache","put","put","get","get"],"args":[[1],[2,1],[2,2],[2],[1]]}',
        expectedOut: "[null,null,null,2,-1]",
        isHidden: true,
      },
    ],
  },
  {
    id: "aaaa4444-4444-4444-8444-444444444444",
    slug: "course-schedule",
    title: "Course Schedule",
    difficulty: "MEDIUM",
    topicTags: ["Graphs", "Topological Sort", "BFS"],
    functionName: "canFinish",
    statementMd: `### Problem Statement

There are a total of \`numCourses\` courses you have to take, labeled from \`0\` to \`numCourses - 1\`. You are given an array \`prerequisites\` where \`prerequisites[i] = [ai, bi]\` indicates that you must take course \`bi\` first if you want to take course \`ai\`.

Return \`true\` if you can finish all courses. Otherwise, return \`false\`.

### Constraints
- \`1 <= numCourses <= 2000\`
- \`0 <= prerequisites.length <= 5000\`
- All pairs \`[ai, bi]\` are unique.`,
    starterCode: {
      javascript: `/**
 * @param {number} numCourses
 * @param {number[][]} prerequisites
 * @return {boolean}
 */
function canFinish(numCourses, prerequisites) {
  const indegree = new Array(numCourses).fill(0);
  const adj = Array.from({ length: numCourses }, () => []);
  for (const [course, pre] of prerequisites) {
    adj[pre].push(course);
    indegree[course]++;
  }
  const queue = [];
  for (let i = 0; i < numCourses; i++) {
    if (indegree[i] === 0) queue.push(i);
  }
  let visited = 0;
  while (queue.length > 0) {
    const curr = queue.shift();
    visited++;
    for (const next of adj[curr]) {
      indegree[next]--;
      if (indegree[next] === 0) queue.push(next);
    }
  }
  return visited === numCourses;
}`,
      python: `from collections import deque

def canFinish(numCourses: int, prerequisites: list[list[int]]) -> bool:
    indegree = [0] * numCourses
    adj = [[] for _ in range(numCourses)]
    for course, pre in prerequisites:
        adj[pre].append(course)
        indegree[course] += 1
    q = deque([i for i in range(numCourses) if indegree[i] == 0])
    visited = 0
    while q:
        curr = q.popleft()
        visited += 1
        for nxt in adj[curr]:
            indegree[nxt] -= 1
            if indegree[nxt] == 0:
                q.append(nxt)
    return visited == numCourses`,
      java: `import java.util.*;

class Solution {
    public boolean canFinish(int numCourses, int[][] prerequisites) {
        int[] indegree = new int[numCourses];
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < numCourses; i++) adj.add(new ArrayList<>());
        for (int[] p : prerequisites) {
            adj.get(p[1]).add(p[0]);
            indegree[p[0]]++;
        }
        Queue<Integer> q = new LinkedList<>();
        for (int i = 0; i < numCourses; i++) if (indegree[i] == 0) q.add(i);
        int visited = 0;
        while (!q.isEmpty()) {
            int curr = q.poll();
            visited++;
            for (int next : adj.get(curr)) {
                if (--indegree[next] == 0) q.add(next);
            }
        }
        return visited == numCourses;
    }
}`,
      cpp: `#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    bool canFinish(int numCourses, vector<vector<int>>& prerequisites) {
        vector<int> indegree(numCourses, 0);
        vector<vector<int>> adj(numCourses);
        for (auto& p : prerequisites) {
            adj[p[1]].push_back(p[0]);
            indegree[p[0]]++;
        }
        queue<int> q;
        for (int i = 0; i < numCourses; i++) if (indegree[i] == 0) q.push(i);
        int visited = 0;
        while (!q.empty()) {
            int curr = q.front(); q.pop();
            visited++;
            for (int nxt : adj[curr]) {
                if (--indegree[nxt] == 0) q.push(nxt);
            }
        }
        return visited == numCourses;
    }
};`,
    },
    referenceSolutionJs: `function canFinish(numCourses, prerequisites) {
  const indegree = new Array(numCourses).fill(0);
  const adj = Array.from({ length: numCourses }, () => []);
  for (const [c, p] of prerequisites) { adj[p].push(c); indegree[c]++; }
  const q = [];
  for (let i = 0; i < numCourses; i++) if (indegree[i] === 0) q.push(i);
  let visited = 0;
  while (q.length) {
    const u = q.shift(); visited++;
    for (const v of adj[u]) if (--indegree[v] === 0) q.push(v);
  }
  return visited === numCourses;
}`,
    testCases: [
      {
        id: "tc-cs-1",
        inputData: '{"numCourses":2,"prerequisites":[[1,0]]}',
        expectedOut: "true",
        isHidden: false,
        explanation: "Take course 0 then course 1.",
      },
      {
        id: "tc-cs-2",
        inputData: '{"numCourses":2,"prerequisites":[[1,0],[0,1]]}',
        expectedOut: "false",
        isHidden: false,
        explanation: "Cycle between course 0 and course 1 makes completion impossible.",
      },
      {
        id: "tc-cs-3",
        inputData: '{"numCourses":4,"prerequisites":[[1,0],[2,0],[3,1],[3,2]]}',
        expectedOut: "true",
        isHidden: true,
      },
    ],
  },
  {
    id: "aaaa5555-5555-4555-8555-555555555555",
    slug: "longest-increasing-subsequence",
    title: "Longest Increasing Subsequence",
    difficulty: "MEDIUM",
    topicTags: ["DP", "Binary Search", "Arrays"],
    functionName: "lengthOfLIS",
    statementMd: `### Problem Statement

Given an integer array \`nums\`, return the length of the **longest strictly increasing subsequence**.

### Constraints
- \`1 <= nums.length <= 2500\`
- \`-10^4 <= nums[i] <= 10^4\`

### Follow-up
Can you come up with an algorithm that runs in $O(n \\log n)$ time complexity using patience sorting / binary search?`,
    starterCode: {
      javascript: `/**
 * @param {number[]} nums
 * @return {number}
 */
function lengthOfLIS(nums) {
  const tails = [];
  for (const num of nums) {
    let left = 0, right = tails.length;
    while (left < right) {
      const mid = (left + right) >> 1;
      if (tails[mid] < num) left = mid + 1;
      else right = mid;
    }
    tails[left] = num;
  }
  return tails.length;
}`,
      python: `from bisect import bisect_left

def lengthOfLIS(nums: list[int]) -> int:
    tails = []
    for x in nums:
        idx = bisect_left(tails, x)
        if idx == len(tails):
            tails.append(x)
        else:
            tails[idx] = x
    return len(tails)`,
      java: `import java.util.*;

class Solution {
    public int lengthOfLIS(int[] nums) {
        int[] tails = new int[nums.length];
        int size = 0;
        for (int x : nums) {
            int i = 0, j = size;
            while (i != j) {
                int m = (i + j) / 2;
                if (tails[m] < x) i = m + 1;
                else j = m;
            }
            tails[i] = x;
            if (i == size) ++size;
        }
        return size;
    }
}`,
      cpp: `#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int lengthOfLIS(vector<int>& nums) {
        vector<int> tails;
        for (int x : nums) {
            auto it = lower_bound(tails.begin(), tails.end(), x);
            if (it == tails.end()) tails.push_back(x);
            else *it = x;
        }
        return (int)tails.size();
    }
};`,
    },
    referenceSolutionJs: `function lengthOfLIS(nums) {
  const tails = [];
  for (const num of nums) {
    let l = 0, r = tails.length;
    while (l < r) {
      const m = (l + r) >> 1;
      if (tails[m] < num) l = m + 1; else r = m;
    }
    tails[l] = num;
  }
  return tails.length;
}`,
    testCases: [
      {
        id: "tc-lis-1",
        inputData: '{"nums":[10,9,2,5,3,7,101,18]}',
        expectedOut: "4",
        isHidden: false,
        explanation: "The longest increasing subsequence is [2,3,7,101], length 4.",
      },
      {
        id: "tc-lis-2",
        inputData: '{"nums":[0,1,0,3,2,3]}',
        expectedOut: "4",
        isHidden: false,
        explanation: "Subsequence [0,1,2,3] has length 4.",
      },
      {
        id: "tc-lis-3",
        inputData: '{"nums":[7,7,7,7,7]}',
        expectedOut: "1",
        isHidden: true,
      },
    ],
  },
  {
    id: "aaaa6666-6666-4666-8666-666666666666",
    slug: "number-of-islands",
    title: "Number of Islands",
    difficulty: "MEDIUM",
    topicTags: ["Graphs", "Trees", "DFS"],
    functionName: "numIslands",
    statementMd: `### Problem Statement

Given an \`m x n\` 2D binary grid \`grid\` which represents a map of \`'1'\`s (land) and \`'0'\`s (water), return the number of islands.

An island is surrounded by water and is formed by connecting adjacent lands horizontally or vertically.

### Constraints
- \`m == grid.length\`, \`n == grid[i].length\`
- \`1 <= m, n <= 300\``,
    starterCode: {
      javascript: `/**
 * @param {string[][]} grid
 * @return {number}
 */
function numIslands(grid) {
  if (!grid.length) return 0;
  const rows = grid.length, cols = grid[0].length;
  let count = 0;

  function dfs(r, c) {
    if (r < 0 || c < 0 || r >= rows || c >= cols || grid[r][c] !== "1") return;
    grid[r][c] = "0";
    dfs(r + 1, c);
    dfs(r - 1, c);
    dfs(r, c + 1);
    dfs(r, c - 1);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === "1") {
        count++;
        dfs(r, c);
      }
    }
  }
  return count;
}`,
      python: `def numIslands(grid: list[list[str]]) -> int:
    if not grid:
        return 0
    rows, cols = len(grid), len(grid[0])
    count = 0

    def dfs(r: int, c: int) -> None:
        if r < 0 or c < 0 or r >= rows or c >= cols or grid[r][c] != "1":
            return
        grid[r][c] = "0"
        dfs(r + 1, c); dfs(r - 1, c); dfs(r, c + 1); dfs(r, c - 1)

    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                count += 1
                dfs(r, c)
    return count`,
      java: `class Solution {
    public int numIslands(char[][] grid) {
        int count = 0;
        for (int r = 0; r < grid.length; r++) {
            for (int c = 0; c < grid[0].length; c++) {
                if (grid[r][c] == '1') {
                    count++;
                    dfs(grid, r, c);
                }
            }
        }
        return count;
    }
    private void dfs(char[][] g, int r, int c) {
        if (r < 0 || c < 0 || r >= g.length || c >= g[0].length || g[r][c] != '1') return;
        g[r][c] = '0';
        dfs(g, r + 1, c); dfs(g, r - 1, c); dfs(g, r, c + 1); dfs(g, r, c - 1);
    }
}`,
      cpp: `#include <vector>
using namespace std;

class Solution {
    void dfs(vector<vector<char>>& g, int r, int c) {
        if (r < 0 || c < 0 || r >= (int)g.size() || c >= (int)g[0].size() || g[r][c] != '1') return;
        g[r][c] = '0';
        dfs(g, r + 1, c); dfs(g, r - 1, c); dfs(g, r, c + 1); dfs(g, r, c - 1);
    }
public:
    int numIslands(vector<vector<char>>& grid) {
        int count = 0;
        for (int r = 0; r < (int)grid.size(); r++)
            for (int c = 0; c < (int)grid[0].size(); c++)
                if (grid[r][c] == '1') { count++; dfs(grid, r, c); }
        return count;
    }
};`,
    },
    referenceSolutionJs: `function numIslands(grid) {
  let count = 0; const rows = grid.length, cols = grid[0].length;
  function dfs(r, c) {
    if (r < 0 || c < 0 || r >= rows || c >= cols || grid[r][c] !== "1") return;
    grid[r][c] = "0"; dfs(r+1,c); dfs(r-1,c); dfs(r,c+1); dfs(r,c-1);
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (grid[r][c] === "1") { count++; dfs(r, c); }
  return count;
}`,
    testCases: [
      {
        id: "tc-ni-1",
        inputData: '{"grid":[["1","1","1","1","0"],["1","1","0","1","0"],["1","1","0","0","0"],["0","0","0","0","0"]]}',
        expectedOut: "1",
        isHidden: false,
        explanation: "One connected landmass.",
      },
      {
        id: "tc-ni-2",
        inputData: '{"grid":[["1","1","0","0","0"],["1","1","0","0","0"],["0","0","1","0","0"],["0","0","0","1","1"]]}',
        expectedOut: "3",
        isHidden: false,
        explanation: "Three distinct islands.",
      },
      {
        id: "tc-ni-3",
        inputData: '{"grid":[["0","0"],["0","0"]]}',
        expectedOut: "0",
        isHidden: true,
      },
    ],
  },
  {
    id: "aaaa7777-7777-4777-8777-777777777777",
    slug: "merge-k-sorted-lists",
    title: "Merge K Sorted Lists",
    difficulty: "HARD",
    topicTags: ["Trees", "Heap", "Divide and Conquer"],
    functionName: "mergeKLists",
    statementMd: `### Problem Statement

You are given an array of \`k\` sorted integer arrays \`lists\`, each sorted in ascending order.

Merge all the sorted arrays into one sorted array and return it. Aim for $O(N \\log k)$ time complexity using a min-heap or divide-and-conquer merging.

### Constraints
- \`k == lists.length\`
- \`0 <= k <= 10^4\`
- \`0 <= lists[i].length <= 500\``,
    starterCode: {
      javascript: `/**
 * @param {number[][]} lists
 * @return {number[]}
 */
function mergeKLists(lists) {
  if (!lists.length) return [];
  const mergeTwo = (a, b) => {
    const res = [];
    let i = 0, j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] <= b[j]) res.push(a[i++]);
      else res.push(b[j++]);
    }
    while (i < a.length) res.push(a[i++]);
    while (j < b.length) res.push(b[j++]);
    return res;
  };
  let interval = 1;
  while (interval < lists.length) {
    for (let i = 0; i + interval < lists.length; i += interval * 2) {
      lists[i] = mergeTwo(lists[i], lists[i + interval]);
    }
    interval *= 2;
  }
  return lists[0];
}`,
      python: `import heapq

def mergeKLists(lists: list[list[int]]) -> list[int]:
    heap = []
    for idx, arr in enumerate(lists):
        if arr:
            heapq.heappush(heap, (arr[0], idx, 0))
    res = []
    while heap:
        val, r, c = heapq.heappop(heap)
        res.append(val)
        if c + 1 < len(lists[r]):
            heapq.heappush(heap, (lists[r][c + 1], r, c + 1))
    return res`,
      java: `import java.util.*;

class Solution {
    public List<Integer> mergeKLists(List<List<Integer>> lists) {
        PriorityQueue<int[]> pq = new PriorityQueue<>(Comparator.comparingInt(a -> a[0]));
        for (int i = 0; i < lists.size(); i++) {
            if (!lists.get(i).isEmpty()) pq.offer(new int[]{lists.get(i).get(0), i, 0});
        }
        List<Integer> res = new ArrayList<>();
        while (!pq.isEmpty()) {
            int[] cur = pq.poll();
            res.add(cur[0]);
            if (cur[2] + 1 < lists.get(cur[1]).size()) {
                pq.offer(new int[]{lists.get(cur[1]).get(cur[2] + 1), cur[1], cur[2] + 1});
            }
        }
        return res;
    }
}`,
      cpp: `#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    vector<int> mergeKLists(vector<vector<int>>& lists) {
        priority_queue<tuple<int,int,int>, vector<tuple<int,int,int>>, greater<>> pq;
        for (int i = 0; i < (int)lists.size(); i++)
            if (!lists[i].empty()) pq.emplace(lists[i][0], i, 0);
        vector<int> res;
        while (!pq.empty()) {
            auto [val, r, c] = pq.top(); pq.pop();
            res.push_back(val);
            if (c + 1 < (int)lists[r].size()) pq.emplace(lists[r][c + 1], r, c + 1);
        }
        return res;
    }
};`,
    },
    referenceSolutionJs: `function mergeKLists(lists) {
  if (!lists.length) return [];
  const mergeTwo = (a, b) => {
    const res = []; let i = 0, j = 0;
    while (i < a.length && j < b.length) res.push(a[i] <= b[j] ? a[i++] : b[j++]);
    while (i < a.length) res.push(a[i++]);
    while (j < b.length) res.push(b[j++]);
    return res;
  };
  let interval = 1;
  while (interval < lists.length) {
    for (let i = 0; i + interval < lists.length; i += interval * 2) lists[i] = mergeTwo(lists[i], lists[i + interval]);
    interval *= 2;
  }
  return lists[0];
}`,
    testCases: [
      {
        id: "tc-mk-1",
        inputData: '{"lists":[[1,4,5],[1,3,4],[2,6]]}',
        expectedOut: "[1,1,2,3,4,4,5,6]",
        isHidden: false,
        explanation: "All three sorted lists merged cleanly.",
      },
      {
        id: "tc-mk-2",
        inputData: '{"lists":[]}',
        expectedOut: "[]",
        isHidden: false,
        explanation: "Empty list input returns [].",
      },
      {
        id: "tc-mk-3",
        inputData: '{"lists":[[-5,0,2],[1,3],[],[4]]}',
        expectedOut: "[-5,0,1,2,3,4]",
        isHidden: true,
      },
    ],
  },
  {
    id: "aaaa8888-8888-4888-8888-888888888888",
    slug: "department-top-three-salaries",
    title: "Department Top Three Salaries (SQL)",
    difficulty: "HARD",
    topicTags: ["SQL", "Window Functions"],
    functionName: "topThreeSalaries",
    statementMd: `### Problem Statement

A company's executives want to see who earns the most money in each department. A **high earner** in a department is an employee who has a salary in the **top three unique salaries** for that department.

Write a query (or JS data transform \`topThreeSalaries(employees, departments)\`) to find the high earners in each department.

### SQL Reference
\`\`\`sql
SELECT Department, Employee, Salary
FROM (
  SELECT d.name AS Department, e.name AS Employee, e.salary AS Salary,
         DENSE_RANK() OVER (PARTITION BY e.departmentId ORDER BY e.salary DESC) AS rnk
  FROM Employee e
  JOIN Department d ON e.departmentId = d.id
) ranked
WHERE rnk <= 3;
\`\`\``,
    starterCode: {
      javascript: `/**
 * @param {Array<{id:number, name:string, salary:number, departmentId:number}>} employees
 * @param {Array<{id:number, name:string}>} departments
 * @return {Array<{Department:string, Employee:string, Salary:number}>}
 */
function topThreeSalaries(employees, departments) {
  const deptMap = new Map(departments.map((d) => [d.id, d.name]));
  const byDept = new Map();
  for (const emp of employees) {
    if (!byDept.has(emp.departmentId)) byDept.set(emp.departmentId, []);
    byDept.get(emp.departmentId).push(emp);
  }
  const result = [];
  for (const [deptId, list] of byDept.entries()) {
    const uniqueTop3 = [...new Set(list.map((e) => e.salary))].sort((a, b) => b - a).slice(0, 3);
    const allowed = new Set(uniqueTop3);
    for (const emp of list) {
      if (allowed.has(emp.salary)) {
        result.push({
          Department: deptMap.get(deptId),
          Employee: emp.name,
          Salary: emp.salary,
        });
      }
    }
  }
  return result.sort((a, b) => a.Department.localeCompare(b.Department) || b.Salary - a.Salary || a.Employee.localeCompare(b.Employee));
}`,
      python: `def topThreeSalaries(employees: list[dict], departments: list[dict]) -> list[dict]:
    dept_map = {d["id"]: d["name"] for d in departments}
    by_dept = {}
    for emp in employees:
        by_dept.setdefault(emp["departmentId"], []).append(emp)
    res = []
    for dept_id, group in by_dept.items():
        top3 = set(sorted({e["salary"] for e in group}, reverse=True)[:3])
        for emp in group:
            if emp["salary"] in top3:
                res.append({"Department": dept_map[dept_id], "Employee": emp["name"], "Salary": emp["salary"]})
    return sorted(res, key=lambda x: (x["Department"], -x["Salary"], x["Employee"]))`,
      sql: `SELECT d.name AS Department, e.name AS Employee, e.salary AS Salary
FROM (
  SELECT *,
         DENSE_RANK() OVER (PARTITION BY departmentId ORDER BY salary DESC) AS rnk
  FROM Employee
) e
JOIN Department d ON e.departmentId = d.id
WHERE e.rnk <= 3
ORDER BY Department ASC, Salary DESC, Employee ASC;`,
      java: `// Use JavaScript or SQL mode to test topThreeSalaries directly in sandbox
class Solution {
    public String info() {
        return "Use DENSE_RANK() OVER (PARTITION BY departmentId ORDER BY salary DESC)";
    }
}`,
      cpp: `// Use JavaScript or SQL mode to test topThreeSalaries directly in sandbox
#include <string>
std::string hint() { return "DENSE_RANK() OVER (PARTITION BY departmentId ORDER BY salary DESC)"; }`,
    },
    referenceSolutionJs: `function topThreeSalaries(employees, departments) {
  const deptMap = new Map(departments.map((d) => [d.id, d.name]));
  const byDept = new Map();
  for (const emp of employees) {
    if (!byDept.has(emp.departmentId)) byDept.set(emp.departmentId, []);
    byDept.get(emp.departmentId).push(emp);
  }
  const result = [];
  for (const [deptId, list] of byDept.entries()) {
    const allowed = new Set([...new Set(list.map((e) => e.salary))].sort((a, b) => b - a).slice(0, 3));
    for (const emp of list) if (allowed.has(emp.salary)) result.push({ Department: deptMap.get(deptId), Employee: emp.name, Salary: emp.salary });
  }
  return result.sort((a, b) => a.Department.localeCompare(b.Department) || b.Salary - a.Salary || a.Employee.localeCompare(b.Employee));
}`,
    testCases: [
      {
        id: "tc-sql-1",
        inputData: '{"employees":[{"id":1,"name":"Joe","salary":85000,"departmentId":1},{"id":2,"name":"Henry","salary":80000,"departmentId":2},{"id":3,"name":"Sam","salary":60000,"departmentId":2},{"id":4,"name":"Max","salary":90000,"departmentId":1},{"id":5,"name":"Janet","salary":69000,"departmentId":1},{"id":6,"name":"Randy","salary":85000,"departmentId":1}],"departments":[{"id":1,"name":"IT"},{"id":2,"name":"Sales"}]}',
        expectedOut: '[{"Department":"IT","Employee":"Max","Salary":90000},{"Department":"IT","Employee":"Joe","Salary":85000},{"Department":"IT","Employee":"Randy","Salary":85000},{"Department":"IT","Employee":"Janet","Salary":69000},{"Department":"Sales","Employee":"Henry","Salary":80000},{"Department":"Sales","Employee":"Sam","Salary":60000}]',
        isHidden: false,
        explanation: "Tied salaries (85000) share rank 2 via DENSE_RANK(), so 4 IT employees qualify.",
      },
      {
        id: "tc-sql-2",
        inputData: '{"employees":[{"id":1,"name":"Ava","salary":120000,"departmentId":1}],"departments":[{"id":1,"name":"Eng"}]}',
        expectedOut: '[{"Department":"Eng","Employee":"Ava","Salary":120000}]',
        isHidden: true,
      },
    ],
  },
];

export const SEED_ROOMS = [
  {
    id: "bbbb1111-1111-4111-8111-111111111111",
    roomCode: "PEER-101",
    title: "Mock Interview #1 — Hashing & Arrays",
    problemId: "aaaa1111-1111-4111-8111-111111111111",
    candidateId: "11111111-1111-4111-8111-111111111111",
    interviewerId: "22222222-2222-4222-8222-222222222222",
    status: "ACTIVE" as const,
    language: "javascript",
    notes: "Candidate explained hash map trade-offs clearly. Ask follow-up about sorted two-pointer variant.",
    scheduledFor: new Date().toISOString(),
  },
  {
    id: "bbbb2222-2222-4222-8222-222222222222",
    roomCode: "SYS-204",
    title: "System Design & LRU Cache Deep Dive",
    problemId: "aaaa3333-3333-4333-8333-333333333333",
    candidateId: "11111111-1111-4111-8111-111111111111",
    interviewerId: "22222222-2222-4222-8222-222222222222",
    status: "SCHEDULED" as const,
    language: "javascript",
    notes: "Focus on O(1) eviction invariants and thread-safety discussion.",
    scheduledFor: new Date(Date.now() + 86400_000).toISOString(),
  },
  {
    id: "bbbb3333-3333-4333-8333-333333333333",
    roomCode: "GRAPH-77",
    title: "Topological Sort Assessment",
    problemId: "aaaa4444-4444-4444-8444-444444444444",
    candidateId: "11111111-1111-4111-8111-111111111111",
    interviewerId: "22222222-2222-4222-8222-222222222222",
    status: "COMPLETED" as const,
    language: "javascript",
    notes: "Completed Kahn's algorithm with clean BFS implementation.",
    scheduledFor: new Date(Date.now() - 86400_000 * 2).toISOString(),
  },
];

export const SEED_SUBMISSIONS = [
  {
    id: "cccc1111-1111-4111-8111-111111111111",
    roomId: "bbbb1111-1111-4111-8111-111111111111",
    userId: "11111111-1111-4111-8111-111111111111",
    problemId: "aaaa1111-1111-4111-8111-111111111111",
    language: "javascript",
    sourceCode: SEED_PROBLEMS[0].referenceSolutionJs,
    explanation: "Used a Map for single-pass complement lookup in O(n) time and O(n) space.",
    status: "ACCEPTED" as const,
    runtimeMs: 42,
    memoryKb: 18420,
    queueLatencyMs: 28,
    passedCount: 4,
    totalCount: 4,
    flaggedReason: null,
    aiScorecard: {
      overallScore: 94,
      timeComplexity: "O(n)",
      spaceComplexity: "O(n)",
      readabilityScore: 9,
      edgeCasesCovered: ["Negative integers", "Duplicate values [3,3]", "Zero target sum"],
      missedEdgeCases: ["Input validation for empty/single-element arrays"],
      optimizationTips: [
        "Solution is already asymptotically optimal for unsorted input.",
        "Consider clarifying integer overflow behavior in typed languages.",
      ],
      followUpQuestions: [
        "How would your approach change if the input array is guaranteed to be sorted and you must use O(1) extra space?",
        "How would you generalize this to Three Sum without duplicate triplets?",
      ],
    },
    createdAt: new Date(Date.now() - 3600_000 * 18).toISOString(),
  },
  {
    id: "cccc2222-2222-4222-8222-222222222222",
    roomId: "bbbb3333-3333-4333-8333-333333333333",
    userId: "11111111-1111-4111-8111-111111111111",
    problemId: "aaaa4444-4444-4444-8444-444444444444",
    language: "javascript",
    sourceCode: SEED_PROBLEMS[3].referenceSolutionJs,
    explanation: "Built adjacency list and indegree table using Kahn's BFS topological sort.",
    status: "ACCEPTED" as const,
    runtimeMs: 64,
    memoryKb: 22100,
    queueLatencyMs: 34,
    passedCount: 3,
    totalCount: 3,
    flaggedReason: null,
    aiScorecard: {
      overallScore: 91,
      timeComplexity: "O(V + E)",
      spaceComplexity: "O(V + E)",
      readabilityScore: 9,
      edgeCasesCovered: ["Cyclic dependencies", "Disconnected graph components"],
      missedEdgeCases: ["Using a head pointer instead of Array.shift() for strict O(V+E)"],
      optimizationTips: [
        "Replace queue.shift() with an index pointer so dequeue is true O(1) instead of O(V).",
      ],
      followUpQuestions: [
        "How would you return a valid topological ordering of courses (Course Schedule II)?",
        "When would 3-color DFS cycle detection be preferable over Kahn's BFS?",
      ],
    },
    createdAt: new Date(Date.now() - 3600_000 * 10).toISOString(),
  },
  {
    id: "cccc3333-3333-4333-8333-333333333333",
    roomId: null,
    userId: "11111111-1111-4111-8111-111111111111",
    problemId: "aaaa5555-5555-4555-8555-555555555555",
    language: "python",
    sourceCode: `def lengthOfLIS(nums):\n    # O(n^2) DP attempt\n    dp = [1] * len(nums)\n    for i in range(len(nums)):\n        for j in range(i):\n            if nums[j] < nums[i]:\n                dp[i] = max(dp[i], dp[j] + 1)\n    return max(dp)`,
    explanation: "Standard quadratic DP tracking LIS ending at each index.",
    status: "TLE" as const,
    runtimeMs: 2005,
    memoryKb: 16800,
    queueLatencyMs: 51,
    passedCount: 2,
    totalCount: 3,
    flaggedReason: "High AST similarity (92%) with public reference snippet",
    aiScorecard: {
      overallScore: 68,
      timeComplexity: "O(n^2)",
      spaceComplexity: "O(n)",
      readabilityScore: 8,
      edgeCasesCovered: ["Strictly increasing vs equal elements"],
      missedEdgeCases: ["Empty array guard before max(dp)", "Large input constraints requiring O(n log n)"],
      optimizationTips: [
        "Maintain a monotonic tails array with binary search (bisect_left) to reduce runtime from O(n^2) to O(n log n).",
      ],
      followUpQuestions: [
        "How can you reconstruct the actual LIS elements when using patience sorting?",
        "What changes if the subsequence only needs to be non-decreasing?",
      ],
    },
    createdAt: new Date(Date.now() - 3600_000 * 4).toISOString(),
  },
  {
    id: "cccc4444-4444-4444-8444-444444444444",
    roomId: null,
    userId: "11111111-1111-4111-8111-111111111111",
    problemId: "aaaa8888-8888-4888-8888-888888888888",
    language: "javascript",
    sourceCode: SEED_PROBLEMS[7].referenceSolutionJs,
    explanation: "Grouped by departmentId, extracted top 3 unique salaries using a Set.",
    status: "ACCEPTED" as const,
    runtimeMs: 55,
    memoryKb: 19450,
    queueLatencyMs: 24,
    passedCount: 2,
    totalCount: 2,
    flaggedReason: null,
    aiScorecard: null,
    createdAt: new Date(Date.now() - 3600_000 * 2).toISOString(),
  },
];

export const SEED_RUBRICS = [
  {
    id: "dddd1111-1111-4111-8111-111111111111",
    roomId: "bbbb3333-3333-4333-8333-333333333333",
    interviewerId: "22222222-2222-4222-8222-222222222222",
    problemSolving: 5,
    codeQuality: 4,
    communication: 5,
    complexity: 4,
    recommendation: "STRONG_HIRE",
    feedbackNotes: "Great clarity walking through Kahn's algorithm and cycle invariants before coding.",
    codeAnnotations: [
      { line: 12, comment: "Nice clean indegree initialization; mention O(V+E) space." },
    ],
    createdAt: new Date(Date.now() - 3600_000 * 9).toISOString(),
  },
];
